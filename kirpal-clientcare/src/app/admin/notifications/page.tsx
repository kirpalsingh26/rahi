import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Bell } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const supabase = await createClient();
  const { data: notifications } = await supabase
    .from("notifications")
    .select("*, client:clients(full_name)")
    .order("created_at", { ascending: false })
    .limit(100);

  const statusVariant: Record<string, any> = {
    pending: "secondary", sent: "success", failed: "destructive", skipped: "outline",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Notifications</h1>
        <p className="text-gray-500 text-sm mt-1">Notification history and delivery status</p>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Retries</TableHead>
                <TableHead>Sent</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!notifications || notifications.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-16 text-gray-400">
                    <Bell className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                    <p className="font-medium">No notifications sent yet</p>
                  </TableCell>
                </TableRow>
              ) : (
                notifications.map((n: any) => (
                  <TableRow key={n.id}>
                    <TableCell className="text-sm font-medium">{n.client?.full_name}</TableCell>
                    <TableCell><span className="text-xs font-mono">{n.type}</span></TableCell>
                    <TableCell><Badge variant="outline" className="text-xs capitalize">{n.channel}</Badge></TableCell>
                    <TableCell className="text-sm max-w-56 truncate">{n.subject}</TableCell>
                    <TableCell className="text-sm text-gray-500">{n.retry_count}</TableCell>
                    <TableCell className="text-sm text-gray-500">{n.sent_at ? formatDateTime(n.sent_at) : "—"}</TableCell>
                    <TableCell><Badge variant={statusVariant[n.status] || "secondary"} className="capitalize">{n.status}</Badge></TableCell>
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
