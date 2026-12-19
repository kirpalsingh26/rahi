// Hostinger API endpoint — admin-only server action
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/server";
import { listHostingerVHosts, listHostingerSubscriptions, syncHostingerData } from "@/lib/hostinger";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action") || "vhosts";

  try {
    if (action === "vhosts") {
      const vhosts = await listHostingerVHosts();
      return NextResponse.json({ data: vhosts });
    }

    if (action === "subscriptions") {
      const subs = await listHostingerSubscriptions();
      return NextResponse.json({ data: subs });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// Sync a specific subscription with Hostinger
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { subscription_id } = await request.json();
  const adminClient = await createAdminClient();

  const { data: sub } = await adminClient
    .from("hosting_subscriptions")
    .select("hostinger_vhost_id")
    .eq("id", subscription_id)
    .single();

  if (!sub?.hostinger_vhost_id) {
    return NextResponse.json({ error: "No Hostinger VHost ID linked" }, { status: 400 });
  }

  const vhostData = await syncHostingerData(sub.hostinger_vhost_id);

  if (vhostData) {
    await adminClient
      .from("hosting_subscriptions")
      .update({
        hostinger_data: vhostData as any,
        last_synced_at: new Date().toISOString(),
      })
      .eq("id", subscription_id);
  }

  return NextResponse.json({ success: true, data: vhostData });
}
