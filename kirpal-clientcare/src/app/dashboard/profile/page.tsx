"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";

export default function ClientProfilePage() {
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState({ full_name: "", phone: "" });
  const [notifPrefs, setNotifPrefs] = useState({
    channel: "email",
    expiry_reminders: true,
    invoice_notifications: true,
    payment_confirmations: true,
    maintenance_updates: true,
  });
  const [clientId, setClientId] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: prof } = await supabase.from("profiles").select("full_name, phone").eq("id", user.id).single();
      if (prof) setProfile({ full_name: prof.full_name || "", phone: prof.phone || "" });

      const { data: client } = await supabase.from("clients").select("id").eq("user_id", user.id).single();
      if (client) {
        setClientId(client.id);
        const { data: prefs } = await supabase.from("notification_preferences").select("*").eq("client_id", client.id).single();
        if (prefs) setNotifPrefs({
          channel: prefs.channel,
          expiry_reminders: prefs.expiry_reminders,
          invoice_notifications: prefs.invoice_notifications,
          payment_confirmations: prefs.payment_confirmations,
          maintenance_updates: prefs.maintenance_updates,
        });
      }
    }
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("profiles").update({ full_name: profile.full_name, phone: profile.phone }).eq("id", user.id);

    if (clientId) {
      await supabase.from("notification_preferences").upsert({
        client_id: clientId,
        ...notifPrefs,
      }, { onConflict: "client_id" });
    }

    toast.success("Profile saved!");
    setLoading(false);
  }

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profile & Settings</h1>
        <p className="text-gray-500 text-sm mt-1">Manage your profile and notification preferences</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Personal Information</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>Full Name</Label>
              <Input value={profile.full_name} onChange={e => setProfile(p => ({ ...p, full_name: e.target.value }))} placeholder="Your name" />
            </div>
            <div className="space-y-1">
              <Label>Phone (for WhatsApp notifications)</Label>
              <Input value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} placeholder="+91 98765 43210" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Notification Preferences</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>Notification Channel</Label>
              <Select value={notifPrefs.channel} onValueChange={v => setNotifPrefs(p => ({ ...p, channel: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Email only</SelectItem>
                  <SelectItem value="whatsapp">WhatsApp only</SelectItem>
                  <SelectItem value="both">Both Email & WhatsApp</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {[
              { key: "expiry_reminders", label: "Hosting expiry reminders" },
              { key: "invoice_notifications", label: "Invoice notifications" },
              { key: "payment_confirmations", label: "Payment confirmations" },
              { key: "maintenance_updates", label: "Maintenance updates" },
            ].map(({ key, label }) => (
              <div key={key} className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id={key}
                  checked={notifPrefs[key as keyof typeof notifPrefs] as boolean}
                  onChange={e => setNotifPrefs(p => ({ ...p, [key]: e.target.checked }))}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <Label htmlFor={key}>{label}</Label>
              </div>
            ))}
          </CardContent>
        </Card>

        <Button type="submit" disabled={loading} className="gap-2">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Changes
        </Button>
      </form>
    </div>
  );
}
