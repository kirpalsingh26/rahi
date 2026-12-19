import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Wrench, Plus } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MaintenancePage() {
  const supabase = await createClient();
  const { data: tasks } = await supabase
    .from("maintenance_tasks")
    .select("*, client:clients(full_name), website:websites(domain)")
    .order("created_at", { ascending: false });

  const priorityVariant: Record<string, any> = {
    low: "secondary", medium: "default", high: "warning", critical: "destructive",
  };
  const statusVariant: Record<string, any> = {
    open: "default", in_progress: "warning", completed: "success", cancelled: "secondary",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Maintenance Tasks</h1>
          <p className="text-gray-500 text-sm mt-1">{tasks?.length || 0} tasks</p>
        </div>
        <Link href="/admin/maintenance/new">
          <Button className="gap-2"><Plus className="h-4 w-4" />Add Task</Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Task</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Website</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!tasks || tasks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-16 text-gray-400">
                    <Wrench className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                    <p className="font-medium">No tasks yet</p>
                  </TableCell>
                </TableRow>
              ) : (
                tasks.map((t: any) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <p className="font-medium text-sm">{t.title}</p>
                      {t.description && <p className="text-xs text-gray-400 truncate max-w-48">{t.description}</p>}
                    </TableCell>
                    <TableCell className="text-sm">{t.client?.full_name}</TableCell>
                    <TableCell className="text-sm text-gray-500">{t.website?.domain || "—"}</TableCell>
                    <TableCell>
                      <Badge variant={priorityVariant[t.priority] || "secondary"} className="capitalize">{t.priority}</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">{t.due_date ? formatDate(t.due_date) : "—"}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[t.status] || "secondary"} className="capitalize text-xs">
                        {t.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/admin/maintenance/${t.id}`}>
                        <Button variant="ghost" size="sm">View</Button>
                      </Link>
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
