// Cron job: Retry failed notifications
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { sendEmail, buildExpiryReminderEmail } from "@/lib/email";
import { sendExpiryReminderWhatsApp } from "@/lib/whatsapp";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminClient = await createAdminClient();
  let retried = 0;

  const { data: pendingNotifs } = await adminClient
    .from("notifications")
    .select("*, client:clients(email, phone, full_name)")
    .eq("status", "failed")
    .lt("retry_count", 3)
    .lte("next_retry_at", new Date().toISOString());

  for (const notif of pendingNotifs || []) {
    try {
      let sent = false;

      if (notif.channel === "email" || notif.channel === "both") {
        sent = await sendEmail({
          to: notif.client.email,
          subject: notif.subject,
          html: `<p>${notif.message}</p>`,
        });
      }

      if ((notif.channel === "whatsapp" || notif.channel === "both") && notif.client.phone) {
        sent = await sendExpiryReminderWhatsApp({
          phone: notif.client.phone,
          clientName: notif.client.full_name,
          domain: notif.subject,
          daysLeft: 0,
          expiryDate: "",
        });
      }

      await adminClient
        .from("notifications")
        .update({
          status: sent ? "sent" : "failed",
          retry_count: notif.retry_count + 1,
          sent_at: sent ? new Date().toISOString() : null,
          next_retry_at: sent ? null : new Date(Date.now() + 24 * 3600000).toISOString(),
        })
        .eq("id", notif.id);

      retried++;
    } catch {}
  }

  return NextResponse.json({ success: true, retried });
}
