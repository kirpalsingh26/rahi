import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Server } from "lucide-react";
import { formatDate, formatCurrency, getExpiryStatus } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ClientSubscriptionsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: client } = await supabase.from("clients").select("id").eq("user_id", user.id).single();
  if (!client) redirect("/dashboard");

  const { data: subs } = await supabase
    .from("hosting_subscriptions")
    .select("*, website:websites(domain, url)")
    .eq("client_id", client.id)
    .order("expiry_date", { ascending: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Hosting Information</h1>
        <p className="text-gray-500 text-sm mt-1">Your active hosting subscriptions</p>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Domain</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Price / Cycle</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!subs || subs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-16 text-gray-400">
                    <Server className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                    <p>No subscriptions found</p>
                  </TableCell>
                </TableRow>
              ) : (
                subs.map((sub: any) => {
                  const expiry = getExpiryStatus(sub.expiry_date);
                  return (
                    <TableRow key={sub.id}>
                      <TableCell className="font-medium text-sm">{sub.website?.domain}</TableCell>
                      <TableCell className="text-sm text-gray-600">{sub.plan_name}</TableCell>
                      <TableCell className="text-sm">
                        {formatCurrency(sub.plan_price, sub.currency)} / {sub.billing_cycle}
                      </TableCell>
                      <TableCell>
                        <p className="text-sm">{formatDate(sub.expiry_date)}</p>
                        <p className={`text-xs ${expiry.daysLeft < 0 ? "text-red-500" : expiry.daysLeft <= 7 ? "text-red-500" : expiry.daysLeft <= 30 ? "text-amber-500" : "text-gray-400"}`}>
                          {expiry.label}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          sub.status === "active" ? "success" :
                          sub.status === "expiring_soon" ? "warning" : "destructive"
                        } className="capitalize">
                          {sub.status.replace(/_/g, " ")}
                        </Badge>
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
