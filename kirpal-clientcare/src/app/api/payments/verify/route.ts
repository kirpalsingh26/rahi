import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/server";
import { validateRazorpaySignature } from "@/lib/utils";
import { sendEmail, buildPaymentConfirmationEmail } from "@/lib/email";
import { sendPaymentConfirmationWhatsApp } from "@/lib/whatsapp";
import { formatCurrency } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      payment_id,
      invoice_id,
    } = await request.json();

    // Verify signature
    const isValid = validateRazorpaySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      process.env.RAZORPAY_KEY_SECRET!
    );

    if (!isValid) {
      return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
    }

    const adminClient = await createAdminClient();

    // Check idempotency
    const { data: existingPayment } = await adminClient
      .from("payments")
      .select("status")
      .eq("razorpay_payment_id", razorpay_payment_id)
      .single();

    if (existingPayment?.status === "completed") {
      return NextResponse.json({ success: true, message: "Already processed" });
    }

    // Update payment record
    await adminClient
      .from("payments")
      .update({
        razorpay_payment_id,
        razorpay_signature,
        status: "completed",
        webhook_verified: false, // webhook will set this
      })
      .eq("id", payment_id);

    // Update invoice
    await adminClient
      .from("invoices")
      .update({ status: "paid", paid_date: new Date().toISOString().split("T")[0] })
      .eq("id", invoice_id);

    // Fetch invoice details for renewal and notification
    const { data: invoice } = await adminClient
      .from("invoices")
      .select("*, client:clients(full_name, email, phone, notification_preferences:notification_preferences(*)), website:websites(domain), subscription_id")
      .eq("id", invoice_id)
      .single();

    // If this is a hosting invoice, create renewal request
    if (invoice?.invoice_type === "hosting" && invoice?.subscription_id) {
      const { data: existingRenewal } = await adminClient
        .from("renewal_requests")
        .select("id")
        .eq("subscription_id", invoice.subscription_id)
        .eq("invoice_id", invoice_id)
        .single();

      if (!existingRenewal) {
        const { data: renewalRequest } = await adminClient
          .from("renewal_requests")
          .insert({
            subscription_id: invoice.subscription_id,
            client_id: invoice.client_id,
            invoice_id,
            payment_id,
            status: "payment_verified",
            payment_verified_at: new Date().toISOString(),
          })
          .select("id")
          .single();

        await adminClient.from("renewal_logs").insert({
          renewal_request_id: renewalRequest?.id,
          action: "payment_verified",
          status: "completed",
          message: `Payment ${razorpay_payment_id} verified. Awaiting admin approval.`,
          performed_by: user.id,
        });
      }
    }

    // Send confirmation notification
    if (invoice?.client) {
      const amount = formatCurrency(invoice.total_amount, invoice.currency);
      const { subject, html } = buildPaymentConfirmationEmail({
        clientName: invoice.client.full_name,
        invoiceNumber: invoice.invoice_number,
        amount,
        domain: invoice.website?.domain || "your subscription",
        paymentId: razorpay_payment_id,
      });

      await Promise.allSettled([
        sendEmail({ to: invoice.client.email, subject, html }),
        invoice.client.phone &&
          sendPaymentConfirmationWhatsApp({
            phone: invoice.client.phone,
            clientName: invoice.client.full_name,
            amount,
            invoiceNumber: invoice.invoice_number,
            domain: invoice.website?.domain || "subscription",
          }),
      ]);

      // Log notification
      await adminClient.from("notifications").insert({
        client_id: invoice.client_id,
        channel: "email",
        type: "payment_confirmation",
        subject,
        message: `Payment of ${amount} received for invoice ${invoice.invoice_number}`,
        status: "sent",
        sent_at: new Date().toISOString(),
      });
    }

    // Audit log
    await adminClient.from("audit_logs").insert({
      user_id: user.id,
      action: "payment_verified",
      resource_type: "payments",
      resource_id: payment_id,
      new_values: { razorpay_payment_id, invoice_id, status: "completed" },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Payment verify error:", err);
    return NextResponse.json({ error: err.message || "Internal error" }, { status: 500 });
  }
}
