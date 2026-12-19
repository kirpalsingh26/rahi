import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileText, Download, CreditCard } from "lucide-react";
import { formatDate, formatCurrency } from "@/lib/utils";
import Link from "next/link";
import { PayInvoiceButton } from "./pay-button";

export const dynamic = "force-dynamic";

export default async function ClientInvoicesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: client } = await supabase.from("clients").select("id").eq("user_id", user.id).single();
  if (!client) redirect("/dashboard");

  const { data: invoices } = await supabase
    .from("invoices")
    .select("*, website:websites(domain), items:invoice_items(*)")
    .eq("client_id", client.id)
    .order("created_at", { ascending: false });

  const statusVariant: Record<string, any> = {
    draft: "secondary", sent: "default", paid: "success",
    overdue: "destructive", cancelled: "secondary",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Invoices</h1>
        <p className="text-gray-500 text-sm mt-1">{invoices?.length || 0} invoices</p>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!invoices || invoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-16 text-gray-400">
                    <FileText className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                    <p className="font-medium">No invoices yet</p>
                  </TableCell>
                </TableRow>
              ) : (
                invoices.map((inv: any) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-mono text-sm font-medium">{inv.invoice_number}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize text-xs">{inv.invoice_type}</Badge>
                    </TableCell>
                    <TableCell className="font-semibold text-sm">{formatCurrency(inv.total_amount, inv.currency)}</TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {inv.due_date ? formatDate(inv.due_date) : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[inv.status] || "secondary"} className="capitalize">{inv.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {(inv.status === "sent" || inv.status === "overdue") && (
                          <PayInvoiceButton invoice={inv} clientId={client.id} />
                        )}
                        {inv.pdf_url && (
                          <a href={inv.pdf_url} target="_blank" rel="noreferrer">
                            <Button variant="ghost" size="sm" className="gap-1">
                              <Download className="h-3 w-3" /> PDF
                            </Button>
                          </a>
                        )}
                      </div>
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
