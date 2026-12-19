"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CreditCard, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface PayInvoiceButtonProps {
  invoice: {
    id: string;
    invoice_number: string;
    total_amount: number;
    currency: string;
  };
  clientId: string;
}

export function PayInvoiceButton({ invoice, clientId }: PayInvoiceButtonProps) {
  const [loading, setLoading] = useState(false);

  async function handlePay() {
    setLoading(true);

    try {
      // Create Razorpay order
      const orderRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoice_id: invoice.id, client_id: clientId }),
      });

      if (!orderRes.ok) {
        const err = await orderRes.json();
        toast.error(err.error || "Failed to create payment order");
        setLoading(false);
        return;
      }

      const { order_id, amount, currency, payment_id } = await orderRes.json();

      // Load Razorpay script
      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Failed to load Razorpay"));
          document.head.appendChild(script);
        });
      }

      const rzp = new window.Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount,
        currency,
        name: "Kirpal ClientCare",
        description: `Payment for Invoice ${invoice.invoice_number}`,
        order_id,
        handler: async function (response: any) {
          // Verify payment
          const verifyRes = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              payment_id,
              invoice_id: invoice.id,
            }),
          });

          if (verifyRes.ok) {
            toast.success("Payment successful! Renewal request submitted for admin approval.");
            window.location.reload();
          } else {
            toast.error("Payment verification failed. Please contact support.");
          }
        },
        prefill: {},
        theme: { color: "#2563eb" },
        modal: { ondismiss: () => setLoading(false) },
      });

      rzp.open();
    } catch (err: any) {
      toast.error(err.message || "Payment failed");
      setLoading(false);
    }
  }

  return (
    <Button size="sm" onClick={handlePay} disabled={loading} className="gap-1.5">
      {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <CreditCard className="h-3 w-3" />}
      {loading ? "Processing..." : `Pay ${formatCurrency(invoice.total_amount, invoice.currency)}`}
    </Button>
  );
}
