import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyWebhookSignature } from "@/lib/razorpay";

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get("x-razorpay-signature") || "";

    const isValid = await verifyWebhookSignature(body, signature);
    if (!isValid) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const event = JSON.parse(body);
    const adminClient = await createAdminClient();

    // Store webhook event (idempotency check)
    const { data: existing } = await adminClient
      .from("webhook_events")
      .select("id, processed")
      .eq("event_type", event.event)
      .eq("payload->entity->id", event.payload?.payment?.entity?.id || "")
      .single();

    if (existing?.processed) {
      return NextResponse.json({ received: true });
    }

    const { data: webhookEvent } = await adminClient
      .from("webhook_events")
      .insert({
        source: "razorpay",
        event_type: event.event,
        payload: event,
        processed: false,
      })
      .select("id")
      .single();

    // Handle payment.captured
    if (event.event === "payment.captured") {
      const payment = event.payload.payment.entity;
      const orderId = payment.order_id;

      // Find payment record
      const { data: paymentRecord } = await adminClient
        .from("payments")
        .select("id, invoice_id")
        .eq("razorpay_order_id", orderId)
        .single();

      if (paymentRecord) {
        await adminClient
          .from("payments")
          .update({
            status: "completed",
            webhook_verified: true,
            payment_method: payment.method,
            metadata: payment,
          })
          .eq("id", paymentRecord.id);

        // Mark webhook processed
        await adminClient
          .from("webhook_events")
          .update({ processed: true, processed_at: new Date().toISOString() })
          .eq("id", webhookEvent?.id);
      }
    }

    // Handle payment.failed
    if (event.event === "payment.failed") {
      const payment = event.payload.payment.entity;
      await adminClient
        .from("payments")
        .update({ status: "failed", metadata: payment })
        .eq("razorpay_order_id", payment.order_id);

      await adminClient
        .from("webhook_events")
        .update({ processed: true, processed_at: new Date().toISOString() })
        .eq("id", webhookEvent?.id);
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    console.error("Webhook error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
