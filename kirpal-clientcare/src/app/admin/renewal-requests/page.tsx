import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RefreshCw, CheckCircle, XCircle } from "lucide-react";
import { formatDate, formatDateTime } from "@/lib/utils";
import Link from "next/link";
import { ApproveRenewalButton } from "./approve-button";

export const dynamic = "force-dynamic";

export default async function RenewalRequestsPage() {
  const supabase = await createClient();
  const { data: requests } = await supabase
    .from("renewal_requests")
    .select("*, client:clients(full_name), subscription:hosting_subscriptions(*, website:websites(domain)), invoice:invoices(invoice_number, total_amount), payment:payments(razorpay_payment_id, status, webhook_verified)")
    .order("created_at", { ascending: false });

  const statusVariant: Record<string, any> = {
    pending_payment: "secondary",
    payment_verified: "warning",
    admin_approved: "default",
    renewal_in_progress: "default",
    renewal_completed: "success",
    renewal_failed: "destructive",
    cancelled: "secondary",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Renewal Requests</h1>
        <p className="text-gray-500 text-sm mt-1">
          {requests?.filter((r: any) => r.status === "payment_verified").length || 0} awaiting approval
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Domain</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Requested</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!requests || requests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-16 text-gray-400">
                    <RefreshCw className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                    <p className="font-medium">No renewal requests</p>
                  </TableCell>
                </TableRow>
              ) : (
                requests.map((req: any) => (
                  <TableRow key={req.id} className={req.status === "payment_verified" ? "bg-amber-50/50 dark:bg-amber-950/20" : ""}>
                    <TableCell className="font-medium text-sm">{req.client?.full_name}</TableCell>
                    <TableCell className="text-sm">{req.subscription?.website?.domain}</TableCell>
                    <TableCell>
                      <p className="font-mono text-xs">{req.invoice?.invoice_number}</p>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        {req.payment?.webhook_verified
                          ? <CheckCircle className="h-4 w-4 text-emerald-500" />
                          : <XCircle className="h-4 w-4 text-gray-300" />}
                        <span className="text-xs capitalize">{req.payment?.status || "—"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">{formatDate(req.requested_at)}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[req.status] || "secondary"} className="text-xs capitalize">
                        {req.status.replace(/_/g, " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {req.status === "payment_verified" && (
                        <ApproveRenewalButton requestId={req.id} subscriptionId={req.subscription?.id} />
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
