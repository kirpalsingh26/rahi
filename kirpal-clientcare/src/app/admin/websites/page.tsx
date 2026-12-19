import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Globe, Plus } from "lucide-react";
import Link from "next/link";
import { formatDate, getExpiryStatus } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function WebsitesPage() {
  const supabase = await createClient();
  const { data: websites } = await supabase
    .from("websites")
    .select("*, client:clients(full_name, email), hosting_subscriptions(status, expiry_date)")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Websites</h1>
          <p className="text-gray-500 text-sm mt-1">{websites?.length || 0} managed websites</p>
        </div>
        <Link href="/admin/websites/new">
          <Button className="gap-2"><Plus className="h-4 w-4" />Add Website</Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Domain</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Hosting Status</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!websites || websites.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-16 text-gray-400">
                    <Globe className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                    <p className="font-medium">No websites yet</p>
                  </TableCell>
                </TableRow>
              ) : (
                websites.map((w: any) => {
                  const sub = w.hosting_subscriptions?.[0];
                  const expiry = sub ? getExpiryStatus(sub.expiry_date) : null;
                  return (
                    <TableRow key={w.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Globe className="h-4 w-4 text-gray-400" />
                          <div>
                            <p className="font-medium text-sm text-gray-900 dark:text-white">{w.domain}</p>
                            <p className="text-xs text-gray-500">{w.name}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-gray-700 dark:text-gray-300">{w.client?.full_name}</p>
                        <p className="text-xs text-gray-400">{w.client?.email}</p>
                      </TableCell>
                      <TableCell>
                        {sub ? (
                          <Badge variant={
                            sub.status === "active" ? "success" :
                            sub.status === "expiring_soon" ? "warning" : "destructive"
                          }>
                            {sub.status.replace("_", " ")}
                          </Badge>
                        ) : <span className="text-gray-400 text-sm">—</span>}
                      </TableCell>
                      <TableCell>
                        {sub ? (
                          <div>
                            <p className="text-sm">{formatDate(sub.expiry_date)}</p>
                            {expiry && (
                              <p className={`text-xs ${expiry.daysLeft < 0 ? "text-red-500" : expiry.daysLeft <= 7 ? "text-red-500" : expiry.daysLeft <= 30 ? "text-amber-500" : "text-gray-400"}`}>
                                {expiry.label}
                              </p>
                            )}
                          </div>
                        ) : <span className="text-gray-400 text-sm">—</span>}
                      </TableCell>
                      <TableCell>
                        <Badge variant={w.is_active ? "success" : "secondary"}>
                          {w.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Link href={`/admin/websites/${w.id}`}>
                          <Button variant="ghost" size="sm">View</Button>
                        </Link>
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
