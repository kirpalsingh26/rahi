import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Globe, Server, FileText, AlertTriangle, CheckCircle, TrendingUp, Wrench } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import Link from "next/link";

export const dynamic = "force-dynamic";

async function getDashboardStats(supabase: ReturnType<typeof createClient> extends Promise<infer T> ? T : never) {
  const [
    { count: totalClients },
    { count: activeClients },
    { count: totalWebsites },
    { count: activeSubscriptions },
    { count: expiringSoon },
    { count: expired },
    { count: pendingInvoices },
    { count: pendingRenewals },
    { count: openMaintenance },
    { data: recentPayments },
    { data: expiringSubscriptions },
  ] = await Promise.all([
    supabase.from("clients").select("*", { count: "exact", head: true }),
    supabase.from("clients").select("*", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("websites").select("*", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("hosting_subscriptions").select("*", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("hosting_subscriptions").select("*", { count: "exact", head: true }).eq("status", "expiring_soon"),
    supabase.from("hosting_subscriptions").select("*", { count: "exact", head: true }).eq("status", "expired"),
    supabase.from("invoices").select("*", { count: "exact", head: true }).eq("status", "sent"),
    supabase.from("renewal_requests").select("*", { count: "exact", head: true }).eq("status", "payment_verified"),
    supabase.from("maintenance_tasks").select("*", { count: "exact", head: true }).in("status", ["open", "in_progress"]),
    supabase.from("payments").select("amount, created_at, invoice_id").eq("status", "completed").order("created_at", { ascending: false }).limit(5),
    supabase.from("hosting_subscriptions").select("*, website:websites(domain, client:clients(full_name))").in("status", ["expiring_soon", "expired"]).order("expiry_date", { ascending: true }).limit(8),
  ]);

  const totalRevenue = (recentPayments || []).reduce((sum, p) => sum + Number(p.amount), 0);

  return {
    totalClients: totalClients || 0,
    activeClients: activeClients || 0,
    totalWebsites: totalWebsites || 0,
    activeSubscriptions: activeSubscriptions || 0,
    expiringSoon: expiringSoon || 0,
    expired: expired || 0,
    pendingInvoices: pendingInvoices || 0,
    pendingRenewals: pendingRenewals || 0,
    openMaintenance: openMaintenance || 0,
    totalRevenue,
    recentPayments: recentPayments || [],
    expiringSubscriptions: expiringSubscriptions || [],
  };
}

export default async function AdminOverviewPage() {
  const supabase = await createClient();
  const stats = await getDashboardStats(supabase);

  const statCards = [
    { label: "Total Clients", value: stats.totalClients, sub: `${stats.activeClients} active`, icon: Users, color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-950" },
    { label: "Websites", value: stats.totalWebsites, sub: "Managed domains", icon: Globe, color: "text-violet-600", bg: "bg-violet-50 dark:bg-violet-950" },
    { label: "Active Subscriptions", value: stats.activeSubscriptions, sub: `${stats.expiringSoon} expiring soon`, icon: Server, color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-950" },
    { label: "Expired", value: stats.expired, sub: "Need renewal", icon: AlertTriangle, color: "text-red-600", bg: "bg-red-50 dark:bg-red-950" },
    { label: "Pending Invoices", value: stats.pendingInvoices, sub: "Awaiting payment", icon: FileText, color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-950" },
    { label: "Renewal Approvals", value: stats.pendingRenewals, sub: "Needs admin action", icon: CheckCircle, color: "text-teal-600", bg: "bg-teal-50 dark:bg-teal-950" },
    { label: "Open Maintenance", value: stats.openMaintenance, sub: "Tasks in progress", icon: Wrench, color: "text-orange-600", bg: "bg-orange-50 dark:bg-orange-950" },
    { label: "Recent Revenue", value: formatCurrency(stats.totalRevenue), sub: "Last 5 payments", icon: TrendingUp, color: "text-green-600", bg: "bg-green-50 dark:bg-green-950" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard Overview</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Monitor your clients and hosting subscriptions</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <Card key={card.label} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{card.label}</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{card.value}</p>
                  <p className="text-xs text-gray-400 mt-1">{card.sub}</p>
                </div>
                <div className={`${card.bg} p-2.5 rounded-lg`}>
                  <card.icon className={`h-5 w-5 ${card.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expiring Subscriptions */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Expiring Subscriptions</CardTitle>
              <Link href="/admin/subscriptions" className="text-xs text-blue-600 hover:underline">View all</Link>
            </div>
          </CardHeader>
          <CardContent>
            {stats.expiringSubscriptions.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <CheckCircle className="h-8 w-8 mx-auto mb-2 text-emerald-400" />
                <p className="text-sm">No expiring subscriptions</p>
              </div>
            ) : (
              <div className="space-y-3">
                {stats.expiringSubscriptions.map((sub: any) => {
                  const days = Math.ceil((new Date(sub.expiry_date).getTime() - Date.now()) / 86400000);
                  return (
                    <div key={sub.id} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{sub.website?.domain}</p>
                        <p className="text-xs text-gray-500">{sub.website?.client?.full_name}</p>
                      </div>
                      <div className="text-right">
                        <Badge variant={days < 0 ? "destructive" : days <= 7 ? "destructive" : "warning"} className="text-xs">
                          {days < 0 ? "Expired" : `${days}d left`}
                        </Badge>
                        <p className="text-xs text-gray-400 mt-1">{formatDate(sub.expiry_date)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {[
                { href: "/admin/clients/new", label: "Add Client", icon: Users, color: "bg-blue-600" },
                { href: "/admin/invoices/new", label: "Create Invoice", icon: FileText, color: "bg-violet-600" },
                { href: "/admin/renewal-requests", label: "Review Renewals", icon: CheckCircle, color: "bg-teal-600" },
                { href: "/admin/maintenance/new", label: "Add Task", icon: Wrench, color: "bg-orange-600" },
              ].map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex flex-col items-center gap-2 p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group"
                >
                  <div className={`${action.color} p-2 rounded-lg`}>
                    <action.icon className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 text-center">{action.label}</span>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
