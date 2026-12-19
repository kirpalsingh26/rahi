import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Globe, Server, FileText, AlertTriangle, CheckCircle } from "lucide-react";
import { formatDate, formatCurrency, getDaysUntilExpiry } from "@/lib/utils";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ClientDashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: client } = await supabase
    .from("clients")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (!client) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-400">
        <AlertTriangle className="h-10 w-10 mb-3" />
        <p className="font-medium">Your account is not linked to a client profile</p>
        <p className="text-sm mt-1">Please contact the administrator.</p>
      </div>
    );
  }

  const [
    { data: websites },
    { data: subscriptions },
    { data: invoices },
    { data: payments },
  ] = await Promise.all([
    supabase.from("websites").select("*").eq("client_id", client.id).eq("is_active", true),
    supabase.from("hosting_subscriptions").select("*, website:websites(domain)").eq("client_id", client.id),
    supabase.from("invoices").select("*").eq("client_id", client.id).eq("status", "sent").order("due_date"),
    supabase.from("payments").select("*").eq("client_id", client.id).eq("status", "completed").order("created_at", { ascending: false }).limit(3),
  ]);

  const expiringSubscriptions = (subscriptions || []).filter(s => {
    const days = getDaysUntilExpiry(s.expiry_date);
    return days <= 30;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Welcome, {client.full_name.split(" ")[0]}
        </h1>
        <p className="text-gray-500 text-sm mt-1">Your hosting and maintenance overview</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Websites", value: websites?.length || 0, icon: Globe, color: "text-blue-600", bg: "bg-blue-50" },
          { label: "Subscriptions", value: subscriptions?.length || 0, icon: Server, color: "text-violet-600", bg: "bg-violet-50" },
          { label: "Pending Invoices", value: invoices?.length || 0, icon: FileText, color: "text-amber-600", bg: "bg-amber-50" },
          { label: "Expiring Soon", value: expiringSubscriptions.length, icon: AlertTriangle, color: "text-red-600", bg: "bg-red-50" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-gray-500">{s.label}</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{s.value}</p>
                </div>
                <div className={`${s.bg} dark:bg-opacity-20 p-2 rounded-lg`}>
                  <s.icon className={`h-5 w-5 ${s.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expiring Subscriptions */}
        {expiringSubscriptions.length > 0 && (
          <Card className="border-amber-200 dark:border-amber-800">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Action Required</h3>
              </div>
              <div className="space-y-3">
                {expiringSubscriptions.map((sub: any) => {
                  const days = getDaysUntilExpiry(sub.expiry_date);
                  return (
                    <div key={sub.id} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
                      <div>
                        <p className="text-sm font-medium">{sub.website?.domain}</p>
                        <p className="text-xs text-gray-500">{sub.plan_name}</p>
                      </div>
                      <div className="text-right">
                        <Badge variant={days < 0 ? "destructive" : days <= 7 ? "destructive" : "warning"}>
                          {days < 0 ? "Expired" : `${days}d left`}
                        </Badge>
                        <p className="text-xs text-gray-400 mt-1">{formatDate(sub.expiry_date)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Pending Invoices */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900 dark:text-white">Pending Invoices</h3>
              <Link href="/dashboard/invoices" className="text-xs text-blue-600 hover:underline">View all</Link>
            </div>
            {!invoices || invoices.length === 0 ? (
              <div className="text-center py-6 text-gray-400">
                <CheckCircle className="h-6 w-6 mx-auto mb-2 text-emerald-400" />
                <p className="text-sm">All invoices paid</p>
              </div>
            ) : (
              <div className="space-y-3">
                {invoices.slice(0, 4).map((inv: any) => (
                  <div key={inv.id} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
                    <div>
                      <p className="text-sm font-medium">{inv.invoice_number}</p>
                      <p className="text-xs text-gray-500 capitalize">{inv.invoice_type}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{formatCurrency(inv.total_amount)}</p>
                      <p className="text-xs text-gray-400">{inv.due_date ? `Due ${formatDate(inv.due_date)}` : ""}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
