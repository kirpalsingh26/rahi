"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { CheckCircle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

export function ApproveRenewalButton({ requestId, subscriptionId }: {
  requestId: string;
  subscriptionId: string;
}) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleApprove() {
    if (!confirm("Approve this renewal request and attempt Hostinger renewal?")) return;
    setLoading(true);

    try {
      const res = await fetch("/api/subscriptions/renew", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ renewal_request_id: requestId, subscription_id: subscriptionId }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Approval failed");
      } else if (data.manual_required) {
        toast.warning("Manual renewal required — check Hostinger hPanel");
      } else {
        toast.success("Renewal approved and processed!");
      }

      router.refresh();
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button size="sm" onClick={handleApprove} disabled={loading} className="gap-1.5">
      {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3" />}
      {loading ? "Processing..." : "Approve & Renew"}
    </Button>
  );
}
