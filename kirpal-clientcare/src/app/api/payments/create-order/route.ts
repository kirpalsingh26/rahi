import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createRazorpayOrder } from "@/lib/razorpay";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { invoice_id, client_id } = await request.json();

    // Fetch invoice
    const { data: invoice, error } = await supabase
      .from("invoices")
      .select("*, client:clients(id, email, full_name)")
      .eq("id", invoice_id)
      .single();

    if (error || !invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    // Verify client ownership
    if (invoice.client_id !== client_id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (invoice.status === "paid") {
      return NextResponse.json({ error: "Invoice already paid" }, { status: 400 });
    }

    // Check for duplicate pending payment
    const { data: existingPayment } = await supabase
      .from("payments")
      .select("id, razorpay_order_id")
      .eq("invoice_id", invoice_id)
      .eq("status", "pending")
      .single();

    if (existingPayment?.razorpay_order_id) {
      // Reuse existing order
      return NextResponse.json({
        order_id: existingPayment.razorpay_order_id,
        amount: Math.round(invoice.total_amount * 100),
        currency: invoice.currency,
        payment_id: existingPayment.id,
      });
    }

    // Create Razorpay order
    const order = await createRazorpayOrder({
      amount: invoice.total_amount,
      currency: invoice.currency,
      receipt: invoice.invoice_number,
      notes: {
        invoice_id,
        client_id,
        invoice_number: invoice.invoice_number,
      },
    });

    // Create payment record
    const { data: payment } = await supabase
      .from("payments")
      .insert({
        invoice_id,
        client_id,
        razorpay_order_id: order.id,
        amount: invoice.total_amount,
        currency: invoice.currency,
        status: "pending",
      })
      .select("id")
      .single();

    // Audit log
    await supabase.from("audit_logs").insert({
      user_id: user.id,
      action: "payment_order_created",
      resource_type: "payments",
      resource_id: payment?.id,
      new_values: { invoice_id, order_id: order.id, amount: invoice.total_amount },
    });

    return NextResponse.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      payment_id: payment?.id,
    });
  } catch (err: any) {
    console.error("Create order error:", err);
    return NextResponse.json({ error: err.message || "Internal error" }, { status: 500 });
  }
}
