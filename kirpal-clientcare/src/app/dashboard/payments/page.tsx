import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CreditCard, CheckCircle } from "lucide-react";
import { formatDate, formatCurrency, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ClientPaymentsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: client } = await supabase.from("clients").select("id").eq("user_id", user.id).single();
  if (!client) redirect("/dashboard");

  const { data: payments } = await supabase
    .from("payments")
    .select("*, invoice:invoices(invoice_number, invoice_type)")
    .eq("client_id", client.id)
    .order("created_at", { ascending: false });

  const statusVariant: Record<string, any> = {
    pending: "secondary", completed: "success", failed: "destructive", refunded: "outline",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Payment History</h1>
        <p className="text-gray-500 text-sm mt-1">{payments?.length || 0} payment records</p>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Payment ID</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!payments || payments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-16 text-gray-400">
                    <CreditCard className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                    <p>No payment records</p>
                  </TableCell>
                </TableRow>
              ) : (
                payments.map((p: any) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <p className="font-mono text-xs">{p.invoice?.invoice_number}</p>
                      <p className="text-xs text-gray-400 capitalize">{p.invoice?.invoice_type}</p>
                    </TableCell>
                    <TableCell className="font-semibold text-sm">{formatCurrency(p.amount, p.currency)}</TableCell>
                    <TableCell className="font-mono text-xs text-gray-500">{p.razorpay_payment_id || "—"}</TableCell>
                    <TableCell>
                      {p.webhook_verified
                        ? <CheckCircle className="h-4 w-4 text-emerald-500" />
                        : <span className="text-xs text-gray-400">Pending</span>}
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">{formatDateTime(p.created_at)}</TableCell>
                    <TableCell><Badge variant={statusVariant[p.status] || "secondary"} className="capitalize">{p.status}</Badge></TableCell>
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
