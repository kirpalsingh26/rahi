export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "admin" | "client";
export type SubscriptionStatus = "active" | "expired" | "expiring_soon" | "cancelled" | "pending";
export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue" | "cancelled";
export type InvoiceType = "hosting" | "maintenance" | "domain" | "other";
export type PaymentStatus = "pending" | "completed" | "failed" | "refunded";
export type RenewalStatus = "pending_payment" | "payment_verified" | "admin_approved" | "renewal_in_progress" | "renewal_completed" | "renewal_failed" | "cancelled";
export type NotificationChannel = "email" | "whatsapp" | "both";
export type NotificationStatus = "pending" | "sent" | "failed" | "skipped";
export type MaintenanceStatus = "open" | "in_progress" | "completed" | "cancelled";
export type MaintenancePriority = "low" | "medium" | "high" | "critical";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  user_id: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  company_name: string | null;
  gst_number: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  profile?: Profile;
}

export interface Website {
  id: string;
  client_id: string;
  domain: string;
  name: string;
  description: string | null;
  url: string | null;
  hostinger_vhost_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  client?: Client;
  hosting_subscriptions?: HostingSubscription[];
}

export interface HostingSubscription {
  id: string;
  website_id: string;
  client_id: string;
  hostinger_subscription_id: string | null;
  plan_name: string;
  plan_price: number;
  currency: string;
  billing_cycle: string;
  start_date: string;
  expiry_date: string;
  status: SubscriptionStatus;
  auto_renew: boolean;
  hostinger_data: Json | null;
  last_synced_at: string | null;
  created_at: string;
  updated_at: string;
  website?: Website;
  client?: Client;
}

export interface DomainSubscription {
  id: string;
  website_id: string;
  client_id: string;
  domain: string;
  registrar: string | null;
  expiry_date: string;
  status: SubscriptionStatus;
  auto_renew: boolean;
  created_at: string;
  updated_at: string;
  website?: Website;
  client?: Client;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  client_id: string;
  website_id: string | null;
  subscription_id: string | null;
  invoice_type: InvoiceType;
  status: InvoiceStatus;
  amount: number;
  tax_amount: number;
  total_amount: number;
  currency: string;
  due_date: string | null;
  paid_date: string | null;
  notes: string | null;
  pdf_url: string | null;
  created_at: string;
  updated_at: string;
  client?: Client;
  website?: Website;
  items?: InvoiceItem[];
  payments?: Payment[];
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
  created_at: string;
}

export interface Payment {
  id: string;
  invoice_id: string;
  client_id: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  razorpay_signature: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  payment_method: string | null;
  webhook_verified: boolean;
  metadata: Json | null;
  created_at: string;
  updated_at: string;
  invoice?: Invoice;
  client?: Client;
}

export interface RenewalRequest {
  id: string;
  subscription_id: string;
  client_id: string;
  invoice_id: string | null;
  payment_id: string | null;
  status: RenewalStatus;
  requested_at: string;
  payment_verified_at: string | null;
  admin_approved_at: string | null;
  admin_approved_by: string | null;
  renewal_attempted_at: string | null;
  renewal_completed_at: string | null;
  renewal_failed_at: string | null;
  failure_reason: string | null;
  new_expiry_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  subscription?: HostingSubscription;
  client?: Client;
  invoice?: Invoice;
  logs?: RenewalLog[];
}

export interface RenewalLog {
  id: string;
  renewal_request_id: string;
  action: string;
  status: string;
  message: string | null;
  performed_by: string | null;
  metadata: Json | null;
  created_at: string;
}

export interface Notification {
  id: string;
  client_id: string;
  subscription_id: string | null;
  channel: NotificationChannel;
  type: string;
  subject: string;
  message: string;
  status: NotificationStatus;
  sent_at: string | null;
  error_message: string | null;
  retry_count: number;
  next_retry_at: string | null;
  created_at: string;
  client?: Client;
}

export interface NotificationPreference {
  id: string;
  client_id: string;
  channel: NotificationChannel;
  expiry_reminders: boolean;
  invoice_notifications: boolean;
  payment_confirmations: boolean;
  maintenance_updates: boolean;
  created_at: string;
  updated_at: string;
  client?: Client;
}

export interface MaintenanceTask {
  id: string;
  client_id: string;
  website_id: string | null;
  invoice_id: string | null;
  title: string;
  description: string | null;
  status: MaintenanceStatus;
  priority: MaintenancePriority;
  estimated_hours: number | null;
  actual_hours: number | null;
  assigned_to: string | null;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  client?: Client;
  website?: Website;
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  old_values: Json | null;
  new_values: Json | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface WebhookEvent {
  id: string;
  source: string;
  event_type: string;
  payload: Json;
  processed: boolean;
  processed_at: string | null;
  error_message: string | null;
  created_at: string;
}

export interface CronJobLog {
  id: string;
  job_name: string;
  started_at: string;
  completed_at: string | null;
  status: string;
  records_processed: number | null;
  error_message: string | null;
  metadata: Json | null;
}

export interface DashboardStats {
  total_clients: number;
  active_clients: number;
  total_websites: number;
  active_subscriptions: number;
  expiring_soon: number;
  expired: number;
  total_revenue: number;
  pending_invoices: number;
  pending_renewals: number;
  open_maintenance: number;
}
