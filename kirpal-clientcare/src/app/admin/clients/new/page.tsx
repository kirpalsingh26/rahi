"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { ArrowLeft, Loader2, UserPlus } from "lucide-react";
import Link from "next/link";

export default function NewClientPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: "", email: "", phone: "", company_name: "",
    gst_number: "", address: "", city: "", state: "", pincode: "",
    notes: "", create_portal_account: false, portal_password: "",
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value, type } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();

    try {
      let userId: string | null = null;

      // Optionally create portal account
      if (form.create_portal_account && form.portal_password) {
        const res = await fetch("/api/clients/create-auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: form.email, password: form.portal_password, full_name: form.full_name }),
        });
        if (res.ok) {
          const data = await res.json();
          userId = data.user_id;
        }
      }

      const { error } = await supabase.from("clients").insert({
        full_name: form.full_name,
        email: form.email,
        phone: form.phone || null,
        company_name: form.company_name || null,
        gst_number: form.gst_number || null,
        address: form.address || null,
        city: form.city || null,
        state: form.state || null,
        pincode: form.pincode || null,
        notes: form.notes || null,
        user_id: userId,
      });

      if (error) throw error;

      toast.success("Client created successfully!");
      router.push("/admin/clients");
    } catch (err: any) {
      toast.error(err.message || "Failed to create client");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/clients">
          <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">New Client</h1>
          <p className="text-sm text-gray-500">Add a new client to the portal</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Basic Information</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="full_name">Full Name *</Label>
                <Input id="full_name" name="full_name" value={form.full_name} onChange={handleChange} required placeholder="Ramesh Kumar" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="email">Email *</Label>
                <Input id="email" name="email" type="email" value={form.email} onChange={handleChange} required placeholder="client@email.com" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" value={form.phone} onChange={handleChange} placeholder="+91 98765 43210" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="company_name">Company</Label>
                <Input id="company_name" name="company_name" value={form.company_name} onChange={handleChange} placeholder="Acme Pvt Ltd" />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="gst_number">GST Number</Label>
              <Input id="gst_number" name="gst_number" value={form.gst_number} onChange={handleChange} placeholder="29ABCDE1234F1Z5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Address</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="address">Street Address</Label>
              <Textarea id="address" name="address" value={form.address} onChange={handleChange} placeholder="123, Main Street" rows={2} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label htmlFor="city">City</Label>
                <Input id="city" name="city" value={form.city} onChange={handleChange} placeholder="Bangalore" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="state">State</Label>
                <Input id="state" name="state" value={form.state} onChange={handleChange} placeholder="Karnataka" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pincode">Pincode</Label>
                <Input id="pincode" name="pincode" value={form.pincode} onChange={handleChange} placeholder="560001" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Portal Access</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="create_portal_account"
                name="create_portal_account"
                checked={form.create_portal_account}
                onChange={handleChange}
                className="h-4 w-4 rounded border-gray-300"
              />
              <Label htmlFor="create_portal_account">Create portal login for this client</Label>
            </div>
            {form.create_portal_account && (
              <div className="space-y-1">
                <Label htmlFor="portal_password">Temporary Password *</Label>
                <Input id="portal_password" name="portal_password" type="password" value={form.portal_password} onChange={handleChange} placeholder="Min 8 characters" />
                <p className="text-xs text-gray-500">Client should change this on first login.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Internal Notes</CardTitle></CardHeader>
          <CardContent>
            <Textarea name="notes" value={form.notes} onChange={handleChange} placeholder="Internal notes about this client..." rows={3} />
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Link href="/admin/clients">
            <Button variant="outline" type="button">Cancel</Button>
          </Link>
          <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <UserPlus className="mr-2 h-4 w-4" />
            Create Client
          </Button>
        </div>
      </form>
    </div>
  );
}
