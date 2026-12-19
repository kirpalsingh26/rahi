import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Globe } from "lucide-react";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ClientWebsitesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: client } = await supabase.from("clients").select("id").eq("user_id", user.id).single();
  if (!client) redirect("/dashboard");

  const { data: websites } = await supabase
    .from("websites")
    .select("*, hosting_subscriptions(status, expiry_date, plan_name)")
    .eq("client_id", client.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Websites</h1>
        <p className="text-gray-500 text-sm mt-1">{websites?.length || 0} websites managed by us</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {!websites || websites.length === 0 ? (
          <div className="col-span-2 text-center py-16 text-gray-400">
            <Globe className="h-10 w-10 mx-auto mb-3 text-gray-300" />
            <p>No websites found</p>
          </div>
        ) : (
          websites.map((w: any) => {
            const sub = w.hosting_subscriptions?.[0];
            return (
              <Card key={w.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-50 dark:bg-blue-950 rounded-lg flex items-center justify-center">
                        <Globe className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white">{w.domain}</p>
                        <p className="text-xs text-gray-500">{w.name}</p>
                      </div>
                    </div>
                    <Badge variant={w.is_active ? "success" : "secondary"}>
                      {w.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  {sub && (
                    <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-gray-400">Plan</p>
                        <p className="font-medium">{sub.plan_name}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Expiry</p>
                        <p className="font-medium">{formatDate(sub.expiry_date)}</p>
                      </div>
                    </div>
                  )}
                  {w.url && (
                    <a href={w.url} target="_blank" rel="noreferrer" className="mt-3 text-xs text-blue-600 hover:underline flex items-center gap-1 block">
                      Visit website →
                    </a>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
