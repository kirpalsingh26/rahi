"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Plus, Trash2, FileText } from "lucide-react";
import Link from "next/link";
import { generateInvoiceNumber, calculateTax, formatCurrency } from "@/lib/utils";

interface InvoiceItem {
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

export default function NewInvoicePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [clients, setClients] = useState<any[]>([]);
  const [websites, setWebsites] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [form, setForm] = useState({
    client_id: "",
    website_id: "",
    subscription_id: "",
    invoice_type: "hosting",
    due_date: "",
    notes: "",
    tax_rate: 18,
    currency: "INR",
  });
  const [items, setItems] = useState<InvoiceItem[]>([
    { description: "", quantity: 1, unit_price: 0, amount: 0 },
  ]);

  useEffect(() => {
    const supabase = createClient();
    supabase.from("clients").select("id, full_name").eq("is_active", true).then(({ data }) => setClients(data || []));
  }, []);

  useEffect(() => {
    if (!form.client_id) return;
    const supabase = createClient();
    supabase.from("websites").select("id, domain").eq("client_id", form.client_id).then(({ data }) => setWebsites(data || []));
    supabase.from("hosting_subscriptions").select("id, plan_name, expiry_date").eq("client_id", form.client_id).then(({ data }) => setSubscriptions(data || []));
  }, [form.client_id]);

  function updateItem(index: number, field: keyof InvoiceItem, value: string | number) {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    if (field === "quantity" || field === "unit_price") {
      updated[index].amount = updated[index].quantity * updated[index].unit_price;
    }
    setItems(updated);
  }

  const subtotal = items.reduce((s, i) => s + i.amount, 0);
  const taxAmount = calculateTax(subtotal, form.tax_rate);
  const total = subtotal + taxAmount;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.client_id) { toast.error("Select a client"); return; }
    if (items.some(i => !i.description || i.amount <= 0)) { toast.error("Fill all line items"); return; }

    setLoading(true);
    const supabase = createClient();
    const invoiceNumber = generateInvoiceNumber();

    const { data: invoice, error } = await supabase
      .from("invoices")
      .insert({
        invoice_number: invoiceNumber,
        client_id: form.client_id,
        website_id: form.website_id || null,
        subscription_id: form.subscription_id || null,
        invoice_type: form.invoice_type,
        status: "sent",
        amount: subtotal,
        tax_amount: taxAmount,
        total_amount: total,
        currency: form.currency,
        due_date: form.due_date || null,
        notes: form.notes || null,
      })
      .select("id")
      .single();

    if (error || !invoice) {
      toast.error(error?.message || "Failed to create invoice");
      setLoading(false);
      return;
    }

    // Insert line items
    await supabase.from("invoice_items").insert(
      items.map(item => ({ invoice_id: invoice.id, ...item }))
    );

    toast.success(`Invoice ${invoiceNumber} created!`);
    router.push("/admin/invoices");
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/invoices"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Create Invoice</h1>
          <p className="text-sm text-gray-500">Generate a new client invoice</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Invoice Details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Client *</Label>
                <Select value={form.client_id} onValueChange={v => setForm(p => ({ ...p, client_id: v, website_id: "", subscription_id: "" }))}>
                  <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                  <SelectContent>
                    {clients.map(c => <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Invoice Type</Label>
                <Select value={form.invoice_type} onValueChange={v => setForm(p => ({ ...p, invoice_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hosting">Hosting</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="domain">Domain</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {websites.length > 0 && (
                <div className="space-y-1">
                  <Label>Website</Label>
                  <Select value={form.website_id} onValueChange={v => setForm(p => ({ ...p, website_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select website" /></SelectTrigger>
                    <SelectContent>
                      {websites.map(w => <SelectItem key={w.id} value={w.id}>{w.domain}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {subscriptions.length > 0 && form.invoice_type === "hosting" && (
                <div className="space-y-1">
                  <Label>Subscription</Label>
                  <Select value={form.subscription_id} onValueChange={v => setForm(p => ({ ...p, subscription_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Link subscription" /></SelectTrigger>
                    <SelectContent>
                      {subscriptions.map(s => <SelectItem key={s.id} value={s.id}>{s.plan_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-1">
                <Label>Due Date</Label>
                <Input type="date" value={form.due_date} onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label>GST Rate (%)</Label>
                <Input type="number" value={form.tax_rate} onChange={e => setForm(p => ({ ...p, tax_rate: Number(e.target.value) }))} min={0} max={28} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Line Items</CardTitle>
              <Button type="button" variant="outline" size="sm" onClick={() => setItems(p => [...p, { description: "", quantity: 1, unit_price: 0, amount: 0 }])}>
                <Plus className="h-3 w-3 mr-1" /> Add Item
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {items.map((item, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-5 space-y-1">
                  {i === 0 && <Label className="text-xs">Description</Label>}
                  <Input placeholder="Hosting renewal — example.com" value={item.description} onChange={e => updateItem(i, "description", e.target.value)} required />
                </div>
                <div className="col-span-2 space-y-1">
                  {i === 0 && <Label className="text-xs">Qty</Label>}
                  <Input type="number" min={1} value={item.quantity} onChange={e => updateItem(i, "quantity", Number(e.target.value))} />
                </div>
                <div className="col-span-2 space-y-1">
                  {i === 0 && <Label className="text-xs">Unit Price</Label>}
                  <Input type="number" min={0} value={item.unit_price} onChange={e => updateItem(i, "unit_price", Number(e.target.value))} />
                </div>
                <div className="col-span-2 space-y-1">
                  {i === 0 && <Label className="text-xs">Amount</Label>}
                  <Input value={formatCurrency(item.amount)} readOnly className="bg-gray-50 dark:bg-gray-800" />
                </div>
                <div className="col-span-1">
                  {items.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" onClick={() => setItems(p => p.filter((_, idx) => idx !== i))}>
                      <Trash2 className="h-4 w-4 text-red-400" />
                    </Button>
                  )}
                </div>
              </div>
            ))}

            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-500"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
              <div className="flex justify-between text-gray-500"><span>GST ({form.tax_rate}%)</span><span>{formatCurrency(taxAmount)}</span></div>
              <div className="flex justify-between font-bold text-base text-gray-900 dark:text-white pt-2 border-t"><span>Total</span><span>{formatCurrency(total)}</span></div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Notes</CardTitle></CardHeader>
          <CardContent>
            <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="Additional notes for the client..." rows={3} />
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Link href="/admin/invoices"><Button variant="outline" type="button">Cancel</Button></Link>
          <Button type="submit" disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileText className="mr-2 h-4 w-4" />}
            Create & Send Invoice
          </Button>
        </div>
      </form>
    </div>
  );
}
