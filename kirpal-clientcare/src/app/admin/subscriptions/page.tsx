import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Server, Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { formatDate, formatCurrency, getExpiryStatus } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SubscriptionsPage() {
  const supabase = await createClient();
  const { data: subs } = await supabase
    .from("hosting_subscriptions")
    .select("*, website:websites(domain), client:clients(full_name)")
    .order("expiry_date", { ascending: true });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Hosting Subscriptions</h1>
          <p className="text-gray-500 text-sm mt-1">{subs?.length || 0} subscriptions</p>
        </div>
        <Link href="/admin/subscriptions/new">
          <Button className="gap-2"><Plus className="h-4 w-4" />Add Subscription</Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Domain</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!subs || subs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-16 text-gray-400">
                    <Server className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                    <p className="font-medium">No subscriptions yet</p>
                  </TableCell>
                </TableRow>
              ) : (
                subs.map((sub: any) => {
                  const expiry = getExpiryStatus(sub.expiry_date);
                  return (
                    <TableRow key={sub.id}>
                      <TableCell>
                        <p className="font-medium text-sm">{sub.website?.domain}</p>
                        <p className="text-xs text-gray-400">{sub.billing_cycle}</p>
                      </TableCell>
                      <TableCell className="text-sm">{sub.client?.full_name}</TableCell>
                      <TableCell className="text-sm">{sub.plan_name}</TableCell>
                      <TableCell className="text-sm font-medium">{formatCurrency(sub.plan_price, sub.currency)}</TableCell>
                      <TableCell>
                        <p className="text-sm">{formatDate(sub.expiry_date)}</p>
                        <p className={`text-xs ${expiry.daysLeft < 0 ? "text-red-500" : expiry.daysLeft <= 30 ? "text-amber-500" : "text-gray-400"}`}>
                          {expiry.label}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          sub.status === "active" ? "success" :
                          sub.status === "expiring_soon" ? "warning" :
                          sub.status === "expired" ? "destructive" : "secondary"
                        }>
                          {sub.status.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Link href={`/admin/subscriptions/${sub.id}`}>
                            <Button variant="ghost" size="sm">View</Button>
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
