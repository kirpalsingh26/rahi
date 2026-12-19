import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CreditCard, CheckCircle, XCircle } from "lucide-react";
import { formatDate, formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PaymentsPage() {
  const supabase = await createClient();
  const { data: payments } = await supabase
    .from("payments")
    .select("*, client:clients(full_name), invoice:invoices(invoice_number, invoice_type)")
    .order("created_at", { ascending: false });

  const statusVariant: Record<string, any> = {
    pending: "secondary", completed: "success", failed: "destructive", refunded: "outline",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Payments</h1>
        <p className="text-gray-500 text-sm mt-1">{payments?.length || 0} payment records</p>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Razorpay ID</TableHead>
                <TableHead>Webhook</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!payments || payments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-16 text-gray-400">
                    <CreditCard className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                    <p className="font-medium">No payments yet</p>
                  </TableCell>
                </TableRow>
              ) : (
                payments.map((p: any) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-sm font-medium">{p.client?.full_name}</TableCell>
                    <TableCell>
                      <p className="font-mono text-xs">{p.invoice?.invoice_number}</p>
                      <p className="text-xs text-gray-400 capitalize">{p.invoice?.invoice_type}</p>
                    </TableCell>
                    <TableCell className="font-semibold text-sm">{formatCurrency(p.amount, p.currency)}</TableCell>
                    <TableCell>
                      <span className="font-mono text-xs text-gray-500">{p.razorpay_payment_id || "—"}</span>
                    </TableCell>
                    <TableCell>
                      {p.webhook_verified
                        ? <CheckCircle className="h-4 w-4 text-emerald-500" />
                        : <XCircle className="h-4 w-4 text-gray-300" />}
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">{formatDate(p.created_at)}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[p.status] || "secondary"} className="capitalize">{p.status}</Badge>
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
