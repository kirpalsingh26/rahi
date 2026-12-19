import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { renewHostingerSubscription } from "@/lib/hostinger";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Verify admin role
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin only" }, { status: 403 });
    }

    const { renewal_request_id, subscription_id } = await request.json();

    const adminClient = await createAdminClient();

    // Get subscription details
    const { data: subscription, error: subError } = await adminClient
      .from("hosting_subscriptions")
      .select("*, website:websites(domain)")
      .eq("id", subscription_id)
      .single();

    if (subError || !subscription) {
      return NextResponse.json({ error: "Subscription not found" }, { status: 404 });
    }

    // Update renewal request to admin_approved
    await adminClient
      .from("renewal_requests")
      .update({
        status: "admin_approved",
        admin_approved_at: new Date().toISOString(),
        admin_approved_by: user.id,
      })
      .eq("id", renewal_request_id);

    await adminClient.from("renewal_logs").insert({
      renewal_request_id,
      action: "admin_approved",
      status: "completed",
      message: `Approved by admin. Attempting Hostinger renewal.`,
      performed_by: user.id,
    });

    // Attempt Hostinger renewal
    await adminClient
      .from("renewal_requests")
      .update({ status: "renewal_in_progress", renewal_attempted_at: new Date().toISOString() })
      .eq("id", renewal_request_id);

    let renewalResult = { success: false, manual_required: false, message: "", new_expiry: undefined as string | undefined };

    if (subscription.hostinger_subscription_id) {
      renewalResult = await renewHostingerSubscription(subscription.hostinger_subscription_id);
    } else {
      renewalResult = {
        success: false,
        manual_required: true,
        message: "No Hostinger subscription ID linked. Manual renewal required.",
        new_expiry: undefined,
      };
    }

    if (renewalResult.success && renewalResult.new_expiry) {
      // Update subscription expiry
      await adminClient
        .from("hosting_subscriptions")
        .update({
          expiry_date: renewalResult.new_expiry.split("T")[0],
          status: "active",
          last_synced_at: new Date().toISOString(),
        })
        .eq("id", subscription_id);

      // Update renewal request
      await adminClient
        .from("renewal_requests")
        .update({
          status: "renewal_completed",
          renewal_completed_at: new Date().toISOString(),
          new_expiry_date: renewalResult.new_expiry.split("T")[0],
        })
        .eq("id", renewal_request_id);

      await adminClient.from("renewal_logs").insert({
        renewal_request_id,
        action: "renewal_completed",
        status: "completed",
        message: `Hostinger renewal successful. New expiry: ${renewalResult.new_expiry}`,
        performed_by: user.id,
      });

      await adminClient.from("audit_logs").insert({
        user_id: user.id,
        action: "subscription_renewed",
        resource_type: "hosting_subscriptions",
        resource_id: subscription_id,
        new_values: { new_expiry: renewalResult.new_expiry, method: "hostinger_api" },
      });

      return NextResponse.json({ success: true, new_expiry: renewalResult.new_expiry });
    } else {
      // Mark as failed or manual
      await adminClient
        .from("renewal_requests")
        .update({
          status: renewalResult.manual_required ? "admin_approved" : "renewal_failed",
          renewal_failed_at: renewalResult.manual_required ? null : new Date().toISOString(),
          failure_reason: renewalResult.message,
          notes: renewalResult.manual_required
            ? "Manual renewal required via Hostinger hPanel"
            : renewalResult.message,
        })
        .eq("id", renewal_request_id);

      await adminClient.from("renewal_logs").insert({
        renewal_request_id,
        action: renewalResult.manual_required ? "manual_renewal_required" : "renewal_failed",
        status: "warning",
        message: renewalResult.message,
        performed_by: user.id,
      });

      return NextResponse.json({
        success: false,
        manual_required: renewalResult.manual_required,
        message: renewalResult.message,
      });
    }
  } catch (err: any) {
    console.error("Renewal error:", err);
    return NextResponse.json({ error: err.message || "Internal error" }, { status: 500 });
  }
}
