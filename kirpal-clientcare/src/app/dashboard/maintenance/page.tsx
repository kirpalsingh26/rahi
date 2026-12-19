import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Wrench } from "lucide-react";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ClientMaintenancePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: client } = await supabase.from("clients").select("id").eq("user_id", user.id).single();
  if (!client) redirect("/dashboard");

  const { data: tasks } = await supabase
    .from("maintenance_tasks")
    .select("*, website:websites(domain)")
    .eq("client_id", client.id)
    .order("created_at", { ascending: false });

  const statusVariant: Record<string, any> = {
    open: "default", in_progress: "warning", completed: "success", cancelled: "secondary",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Maintenance Tasks</h1>
        <p className="text-gray-500 text-sm mt-1">Your website maintenance requests and status</p>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Task</TableHead>
                <TableHead>Website</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!tasks || tasks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-16 text-gray-400">
                    <Wrench className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                    <p>No maintenance tasks</p>
                  </TableCell>
                </TableRow>
              ) : (
                tasks.map((t: any) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <p className="text-sm font-medium">{t.title}</p>
                      {t.description && <p className="text-xs text-gray-400 truncate max-w-56">{t.description}</p>}
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">{t.website?.domain || "—"}</TableCell>
                    <TableCell><Badge variant={t.priority === "critical" || t.priority === "high" ? "destructive" : "secondary"} className="capitalize text-xs">{t.priority}</Badge></TableCell>
                    <TableCell className="text-sm text-gray-500">{t.due_date ? formatDate(t.due_date) : "—"}</TableCell>
                    <TableCell><Badge variant={statusVariant[t.status] || "secondary"} className="capitalize text-xs">{t.status.replace("_", " ")}</Badge></TableCell>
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
