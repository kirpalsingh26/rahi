// Cron job: Check expiring subscriptions and send notifications
// Called by Vercel Cron at 06:00 UTC daily

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { sendEmail, buildExpiryReminderEmail } from "@/lib/email";
import { sendExpiryReminderWhatsApp } from "@/lib/whatsapp";
import { formatDate } from "@/lib/utils";

const REMINDER_DAYS = [30, 15, 7, 3, 1];

export async function GET(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminClient = await createAdminClient();
  const jobLog = await adminClient
    .from("cron_job_logs")
    .insert({ job_name: "expiry_check", started_at: new Date().toISOString(), status: "running" })
    .select("id")
    .single();

  let processed = 0;
  let errors = 0;

  try {
    // Update subscription statuses first
    await adminClient.rpc("update_subscription_status");

    // Get all active/expiring subscriptions with client info
    const { data: subscriptions } = await adminClient
      .from("hosting_subscriptions")
      .select(`
        *, 
        website:websites(domain),
        client:clients(
          id, full_name, email, phone,
          notification_preferences:notification_preferences(channel, expiry_reminders)
        )
      `)
      .in("status", ["active", "expiring_soon"])
      .gte("expiry_date", new Date().toISOString().split("T")[0]);

    if (!subscriptions) {
      throw new Error("Failed to fetch subscriptions");
    }

    for (const sub of subscriptions) {
      const expiryDate = new Date(sub.expiry_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const daysLeft = Math.ceil((expiryDate.getTime() - today.getTime()) / 86400000);

      if (!REMINDER_DAYS.includes(daysLeft)) continue;

      const client = sub.client;
      if (!client) continue;

      const prefs = client.notification_preferences;
      if (prefs && !prefs.expiry_reminders) continue;

      const channel = prefs?.channel || "email";

      // Check if already notified today for this daysLeft value
      const { data: existingNotif } = await adminClient
        .from("notifications")
        .select("id")
        .eq("client_id", client.id)
        .eq("subscription_id", sub.id)
        .eq("type", `expiry_reminder_${daysLeft}d`)
        .gte("created_at", new Date().toISOString().split("T")[0])
        .single();

      if (existingNotif) continue; // Already sent today

      const domain = sub.website?.domain || "your domain";
      const expiryDateStr = formatDate(sub.expiry_date);

      // Create notification record
      const { data: notifRecord } = await adminClient
        .from("notifications")
        .insert({
          client_id: client.id,
          subscription_id: sub.id,
          channel,
          type: `expiry_reminder_${daysLeft}d`,
          subject: `Hosting renewal reminder — ${domain} expires in ${daysLeft} days`,
          message: `Your hosting for ${domain} expires in ${daysLeft} days (${expiryDateStr})`,
          status: "pending",
          retry_count: 0,
        })
        .select("id")
        .single();

      let sent = false;

      try {
        if (channel === "email" || channel === "both") {
          const { subject, html } = buildExpiryReminderEmail({
            clientName: client.full_name,
            domain,
            expiryDate: expiryDateStr,
            daysLeft,
          });
          sent = await sendEmail({ to: client.email, subject, html });
        }

        if ((channel === "whatsapp" || channel === "both") && client.phone) {
          await sendExpiryReminderWhatsApp({
            phone: client.phone,
            clientName: client.full_name,
            domain,
            daysLeft,
            expiryDate: expiryDateStr,
          });
          sent = true;
        }

        await adminClient
          .from("notifications")
          .update({ status: sent ? "sent" : "failed", sent_at: sent ? new Date().toISOString() : null })
          .eq("id", notifRecord?.id);

        processed++;
      } catch (notifError: any) {
        errors++;
        await adminClient
          .from("notifications")
          .update({
            status: "failed",
            error_message: notifError.message,
            retry_count: 1,
            next_retry_at: new Date(Date.now() + 4 * 3600000).toISOString(),
          })
          .eq("id", notifRecord?.id);
      }
    }

    await adminClient
      .from("cron_job_logs")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        records_processed: processed,
        metadata: { errors, total_subscriptions: subscriptions.length },
      })
      .eq("id", jobLog.data?.id);

    return NextResponse.json({ success: true, processed, errors });
  } catch (err: any) {
    await adminClient
      .from("cron_job_logs")
      .update({
        status: "failed",
        completed_at: new Date().toISOString(),
        error_message: err.message,
        records_processed: processed,
      })
      .eq("id", jobLog.data?.id);

    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
