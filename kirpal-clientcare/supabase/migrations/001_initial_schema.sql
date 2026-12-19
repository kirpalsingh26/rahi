-- ============================================================
-- Kirpal ClientCare — Complete Database Migration
-- Run in Supabase SQL Editor (or via supabase db push)
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── ENUMS ───────────────────────────────────────────────────────────────────

CREATE TYPE user_role AS ENUM ('admin', 'client');
CREATE TYPE subscription_status AS ENUM ('active', 'expired', 'expiring_soon', 'cancelled', 'pending');
CREATE TYPE invoice_status AS ENUM ('draft', 'sent', 'paid', 'overdue', 'cancelled');
CREATE TYPE invoice_type AS ENUM ('hosting', 'maintenance', 'domain', 'other');
CREATE TYPE payment_status AS ENUM ('pending', 'completed', 'failed', 'refunded');
CREATE TYPE renewal_status AS ENUM (
  'pending_payment', 'payment_verified', 'admin_approved',
  'renewal_in_progress', 'renewal_completed', 'renewal_failed', 'cancelled'
);
CREATE TYPE notification_channel AS ENUM ('email', 'whatsapp', 'both');
CREATE TYPE notification_status AS ENUM ('pending', 'sent', 'failed', 'skipped');
CREATE TYPE maintenance_status AS ENUM ('open', 'in_progress', 'completed', 'cancelled');
CREATE TYPE maintenance_priority AS ENUM ('low', 'medium', 'high', 'critical');

-- ─── PROFILES ────────────────────────────────────────────────────────────────

CREATE TABLE profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email         TEXT NOT NULL UNIQUE,
  full_name     TEXT,
  phone         TEXT,
  avatar_url    TEXT,
  role          user_role NOT NULL DEFAULT 'client',
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_role ON profiles(role);

-- ─── CLIENTS ─────────────────────────────────────────────────────────────────

CREATE TABLE clients (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID REFERENCES profiles(id) ON DELETE SET NULL,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  phone         TEXT,
  company_name  TEXT,
  gst_number    TEXT,
  address       TEXT,
  city          TEXT,
  state         TEXT,
  pincode       TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_clients_user_id ON clients(user_id);
CREATE INDEX idx_clients_email ON clients(email);
CREATE INDEX idx_clients_is_active ON clients(is_active);

-- ─── WEBSITES ────────────────────────────────────────────────────────────────

CREATE TABLE websites (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id             UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  domain                TEXT NOT NULL UNIQUE,
  name                  TEXT NOT NULL,
  description           TEXT,
  url                   TEXT,
  hostinger_vhost_id    TEXT,
  is_active             BOOLEAN NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_websites_client_id ON websites(client_id);
CREATE INDEX idx_websites_domain ON websites(domain);

-- ─── HOSTING SUBSCRIPTIONS ───────────────────────────────────────────────────

CREATE TABLE hosting_subscriptions (
  id                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  website_id                  UUID NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
  client_id                   UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  hostinger_subscription_id   TEXT,
  plan_name                   TEXT NOT NULL,
  plan_price                  NUMERIC(10, 2) NOT NULL DEFAULT 0,
  currency                    TEXT NOT NULL DEFAULT 'INR',
  billing_cycle               TEXT NOT NULL DEFAULT 'yearly',
  start_date                  DATE NOT NULL,
  expiry_date                 DATE NOT NULL,
  status                      subscription_status NOT NULL DEFAULT 'active',
  auto_renew                  BOOLEAN NOT NULL DEFAULT false,
  hostinger_data              JSONB,
  last_synced_at              TIMESTAMPTZ,
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_hosting_subs_website_id ON hosting_subscriptions(website_id);
CREATE INDEX idx_hosting_subs_client_id ON hosting_subscriptions(client_id);
CREATE INDEX idx_hosting_subs_expiry_date ON hosting_subscriptions(expiry_date);
CREATE INDEX idx_hosting_subs_status ON hosting_subscriptions(status);

-- ─── DOMAIN SUBSCRIPTIONS ────────────────────────────────────────────────────

CREATE TABLE domain_subscriptions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  website_id    UUID NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
  client_id     UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  domain        TEXT NOT NULL,
  registrar     TEXT,
  expiry_date   DATE NOT NULL,
  status        subscription_status NOT NULL DEFAULT 'active',
  auto_renew    BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_domain_subs_client_id ON domain_subscriptions(client_id);
CREATE INDEX idx_domain_subs_expiry_date ON domain_subscriptions(expiry_date);

-- ─── INVOICES ────────────────────────────────────────────────────────────────

CREATE TABLE invoices (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_number    TEXT NOT NULL UNIQUE,
  client_id         UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  website_id        UUID REFERENCES websites(id) ON DELETE SET NULL,
  subscription_id   UUID REFERENCES hosting_subscriptions(id) ON DELETE SET NULL,
  invoice_type      invoice_type NOT NULL DEFAULT 'hosting',
  status            invoice_status NOT NULL DEFAULT 'draft',
  amount            NUMERIC(10, 2) NOT NULL DEFAULT 0,
  tax_amount        NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total_amount      NUMERIC(10, 2) NOT NULL DEFAULT 0,
  currency          TEXT NOT NULL DEFAULT 'INR',
  due_date          DATE,
  paid_date         DATE,
  notes             TEXT,
  pdf_url           TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_invoices_client_id ON invoices(client_id);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_invoice_type ON invoices(invoice_type);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);
CREATE INDEX idx_invoices_number ON invoices(invoice_number);

-- ─── INVOICE ITEMS ───────────────────────────────────────────────────────────

CREATE TABLE invoice_items (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id    UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  description   TEXT NOT NULL,
  quantity      NUMERIC(10, 2) NOT NULL DEFAULT 1,
  unit_price    NUMERIC(10, 2) NOT NULL,
  amount        NUMERIC(10, 2) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_invoice_items_invoice_id ON invoice_items(invoice_id);

-- ─── PAYMENTS ────────────────────────────────────────────────────────────────

CREATE TABLE payments (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id            UUID NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
  client_id             UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  razorpay_order_id     TEXT UNIQUE,
  razorpay_payment_id   TEXT UNIQUE,
  razorpay_signature    TEXT,
  amount                NUMERIC(10, 2) NOT NULL,
  currency              TEXT NOT NULL DEFAULT 'INR',
  status                payment_status NOT NULL DEFAULT 'pending',
  payment_method        TEXT,
  webhook_verified      BOOLEAN NOT NULL DEFAULT false,
  metadata              JSONB,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_invoice_id ON payments(invoice_id);
CREATE INDEX idx_payments_client_id ON payments(client_id);
CREATE INDEX idx_payments_razorpay_order ON payments(razorpay_order_id);
CREATE INDEX idx_payments_razorpay_payment ON payments(razorpay_payment_id);
CREATE INDEX idx_payments_status ON payments(status);

-- ─── RENEWAL REQUESTS ────────────────────────────────────────────────────────

CREATE TABLE renewal_requests (
  id                        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subscription_id           UUID NOT NULL REFERENCES hosting_subscriptions(id) ON DELETE RESTRICT,
  client_id                 UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  invoice_id                UUID REFERENCES invoices(id) ON DELETE SET NULL,
  payment_id                UUID REFERENCES payments(id) ON DELETE SET NULL,
  status                    renewal_status NOT NULL DEFAULT 'pending_payment',
  requested_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  payment_verified_at       TIMESTAMPTZ,
  admin_approved_at         TIMESTAMPTZ,
  admin_approved_by         UUID REFERENCES profiles(id) ON DELETE SET NULL,
  renewal_attempted_at      TIMESTAMPTZ,
  renewal_completed_at      TIMESTAMPTZ,
  renewal_failed_at         TIMESTAMPTZ,
  failure_reason            TEXT,
  new_expiry_date           DATE,
  notes                     TEXT,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_renewal_requests_subscription_id ON renewal_requests(subscription_id);
CREATE INDEX idx_renewal_requests_client_id ON renewal_requests(client_id);
CREATE INDEX idx_renewal_requests_status ON renewal_requests(status);

-- ─── RENEWAL LOGS ────────────────────────────────────────────────────────────

CREATE TABLE renewal_logs (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  renewal_request_id    UUID NOT NULL REFERENCES renewal_requests(id) ON DELETE CASCADE,
  action                TEXT NOT NULL,
  status                TEXT NOT NULL,
  message               TEXT,
  performed_by          UUID REFERENCES profiles(id) ON DELETE SET NULL,
  metadata              JSONB,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_renewal_logs_request_id ON renewal_logs(renewal_request_id);

-- ─── NOTIFICATIONS ───────────────────────────────────────────────────────────

CREATE TABLE notifications (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id         UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  subscription_id   UUID REFERENCES hosting_subscriptions(id) ON DELETE SET NULL,
  channel           notification_channel NOT NULL DEFAULT 'email',
  type              TEXT NOT NULL,
  subject           TEXT NOT NULL,
  message           TEXT NOT NULL,
  status            notification_status NOT NULL DEFAULT 'pending',
  sent_at           TIMESTAMPTZ,
  error_message     TEXT,
  retry_count       INTEGER NOT NULL DEFAULT 0,
  next_retry_at     TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_client_id ON notifications(client_id);
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_notifications_next_retry ON notifications(next_retry_at);
CREATE INDEX idx_notifications_type ON notifications(type);

-- ─── NOTIFICATION PREFERENCES ────────────────────────────────────────────────

CREATE TABLE notification_preferences (
  id                        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id                 UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE UNIQUE,
  channel                   notification_channel NOT NULL DEFAULT 'email',
  expiry_reminders          BOOLEAN NOT NULL DEFAULT true,
  invoice_notifications     BOOLEAN NOT NULL DEFAULT true,
  payment_confirmations     BOOLEAN NOT NULL DEFAULT true,
  maintenance_updates       BOOLEAN NOT NULL DEFAULT true,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notif_prefs_client_id ON notification_preferences(client_id);

-- ─── MAINTENANCE TASKS ───────────────────────────────────────────────────────

CREATE TABLE maintenance_tasks (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id         UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  website_id        UUID REFERENCES websites(id) ON DELETE SET NULL,
  invoice_id        UUID REFERENCES invoices(id) ON DELETE SET NULL,
  title             TEXT NOT NULL,
  description       TEXT,
  status            maintenance_status NOT NULL DEFAULT 'open',
  priority          maintenance_priority NOT NULL DEFAULT 'medium',
  estimated_hours   NUMERIC(6, 2),
  actual_hours      NUMERIC(6, 2),
  assigned_to       UUID REFERENCES profiles(id) ON DELETE SET NULL,
  due_date          DATE,
  completed_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_maintenance_client_id ON maintenance_tasks(client_id);
CREATE INDEX idx_maintenance_status ON maintenance_tasks(status);
CREATE INDEX idx_maintenance_priority ON maintenance_tasks(priority);

-- ─── AUDIT LOGS ──────────────────────────────────────────────────────────────

CREATE TABLE audit_logs (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID REFERENCES profiles(id) ON DELETE SET NULL,
  action          TEXT NOT NULL,
  resource_type   TEXT NOT NULL,
  resource_id     UUID,
  old_values      JSONB,
  new_values      JSONB,
  ip_address      INET,
  user_agent      TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- ─── WEBHOOK EVENTS ──────────────────────────────────────────────────────────

CREATE TABLE webhook_events (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source          TEXT NOT NULL,
  event_type      TEXT NOT NULL,
  payload         JSONB NOT NULL,
  processed       BOOLEAN NOT NULL DEFAULT false,
  processed_at    TIMESTAMPTZ,
  error_message   TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_webhook_events_source ON webhook_events(source);
CREATE INDEX idx_webhook_events_processed ON webhook_events(processed);
CREATE INDEX idx_webhook_events_created_at ON webhook_events(created_at DESC);

-- ─── CRON JOB LOGS ───────────────────────────────────────────────────────────

CREATE TABLE cron_job_logs (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_name            TEXT NOT NULL,
  started_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at        TIMESTAMPTZ,
  status              TEXT NOT NULL DEFAULT 'running',
  records_processed   INTEGER,
  error_message       TEXT,
  metadata            JSONB
);

CREATE INDEX idx_cron_logs_job_name ON cron_job_logs(job_name);
CREATE INDEX idx_cron_logs_started_at ON cron_job_logs(started_at DESC);

-- ─── UPDATED_AT TRIGGERS ─────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_clients_updated_at BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_websites_updated_at BEFORE UPDATE ON websites FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_hosting_subs_updated_at BEFORE UPDATE ON hosting_subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_invoices_updated_at BEFORE UPDATE ON invoices FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_renewal_requests_updated_at BEFORE UPDATE ON renewal_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_notif_prefs_updated_at BEFORE UPDATE ON notification_preferences FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_maintenance_updated_at BEFORE UPDATE ON maintenance_tasks FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_domain_subs_updated_at BEFORE UPDATE ON domain_subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─── AUTO-CREATE PROFILE ON SIGNUP ───────────────────────────────────────────

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'client')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ─── UPDATE SUBSCRIPTION STATUS ──────────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_subscription_status()
RETURNS void AS $$
BEGIN
  UPDATE hosting_subscriptions SET status = 'expired'
  WHERE expiry_date < CURRENT_DATE AND status IN ('active', 'expiring_soon');

  UPDATE hosting_subscriptions SET status = 'expiring_soon'
  WHERE expiry_date >= CURRENT_DATE
    AND expiry_date <= CURRENT_DATE + INTERVAL '30 days'
    AND status = 'active';
END;
$$ LANGUAGE plpgsql;

-- ─── ROW LEVEL SECURITY ──────────────────────────────────────────────────────

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE websites ENABLE ROW LEVEL SECURITY;
ALTER TABLE hosting_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE domain_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE renewal_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE renewal_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE cron_job_logs ENABLE ROW LEVEL SECURITY;

-- Helper function: get current user role
CREATE OR REPLACE FUNCTION get_my_role()
RETURNS TEXT AS $$
  SELECT role::TEXT FROM profiles WHERE id = auth.uid();
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Helper function: get current client id
CREATE OR REPLACE FUNCTION get_my_client_id()
RETURNS UUID AS $$
  SELECT id FROM clients WHERE user_id = auth.uid() LIMIT 1;
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- PROFILES
CREATE POLICY "profiles_self_read" ON profiles FOR SELECT USING (id = auth.uid() OR get_my_role() = 'admin');
CREATE POLICY "profiles_self_update" ON profiles FOR UPDATE USING (id = auth.uid());
CREATE POLICY "profiles_admin_all" ON profiles FOR ALL USING (get_my_role() = 'admin');

-- CLIENTS
CREATE POLICY "clients_admin_all" ON clients FOR ALL USING (get_my_role() = 'admin');
CREATE POLICY "clients_self_read" ON clients FOR SELECT USING (user_id = auth.uid());

-- WEBSITES
CREATE POLICY "websites_admin_all" ON websites FOR ALL USING (get_my_role() = 'admin');
CREATE POLICY "websites_client_read" ON websites FOR SELECT USING (
  client_id = get_my_client_id()
);

-- HOSTING SUBSCRIPTIONS
CREATE POLICY "hosting_subs_admin_all" ON hosting_subscriptions FOR ALL USING (get_my_role() = 'admin');
CREATE POLICY "hosting_subs_client_read" ON hosting_subscriptions FOR SELECT USING (
  client_id = get_my_client_id()
);

-- DOMAIN SUBSCRIPTIONS
CREATE POLICY "domain_subs_admin_all" ON domain_subscriptions FOR ALL USING (get_my_role() = 'admin');
CREATE POLICY "domain_subs_client_read" ON domain_subscriptions FOR SELECT USING (
  client_id = get_my_client_id()
);

-- INVOICES
CREATE POLICY "invoices_admin_all" ON invoices FOR ALL USING (get_my_role() = 'admin');
CREATE POLICY "invoices_client_read" ON invoices FOR SELECT USING (
  client_id = get_my_client_id()
);

-- INVOICE ITEMS
CREATE POLICY "invoice_items_admin_all" ON invoice_items FOR ALL USING (get_my_role() = 'admin');
CREATE POLICY "invoice_items_client_read" ON invoice_items FOR SELECT USING (
  invoice_id IN (SELECT id FROM invoices WHERE client_id = get_my_client_id())
);

-- PAYMENTS
CREATE POLICY "payments_admin_all" ON payments FOR ALL USING (get_my_role() = 'admin');
CREATE POLICY "payments_client_read" ON payments FOR SELECT USING (
  client_id = get_my_client_id()
);

-- RENEWAL REQUESTS
CREATE POLICY "renewal_requests_admin_all" ON renewal_requests FOR ALL USING (get_my_role() = 'admin');
CREATE POLICY "renewal_requests_client_read" ON renewal_requests FOR SELECT USING (
  client_id = get_my_client_id()
);
CREATE POLICY "renewal_requests_client_insert" ON renewal_requests FOR INSERT WITH CHECK (
  client_id = get_my_client_id()
);

-- RENEWAL LOGS
CREATE POLICY "renewal_logs_admin_all" ON renewal_logs FOR ALL USING (get_my_role() = 'admin');
CREATE POLICY "renewal_logs_client_read" ON renewal_logs FOR SELECT USING (
  renewal_request_id IN (
    SELECT id FROM renewal_requests WHERE client_id = get_my_client_id()
  )
);

-- NOTIFICATIONS
CREATE POLICY "notifications_admin_all" ON notifications FOR ALL USING (get_my_role() = 'admin');
CREATE POLICY "notifications_client_read" ON notifications FOR SELECT USING (
  client_id = get_my_client_id()
);

-- NOTIFICATION PREFERENCES
CREATE POLICY "notif_prefs_admin_all" ON notification_preferences FOR ALL USING (get_my_role() = 'admin');
CREATE POLICY "notif_prefs_client_all" ON notification_preferences FOR ALL USING (
  client_id = get_my_client_id()
);

-- MAINTENANCE TASKS
CREATE POLICY "maintenance_admin_all" ON maintenance_tasks FOR ALL USING (get_my_role() = 'admin');
CREATE POLICY "maintenance_client_read" ON maintenance_tasks FOR SELECT USING (
  client_id = get_my_client_id()
);
CREATE POLICY "maintenance_client_insert" ON maintenance_tasks FOR INSERT WITH CHECK (
  client_id = get_my_client_id()
);

-- AUDIT LOGS
CREATE POLICY "audit_logs_admin_all" ON audit_logs FOR ALL USING (get_my_role() = 'admin');
CREATE POLICY "audit_logs_self_read" ON audit_logs FOR SELECT USING (user_id = auth.uid());

-- WEBHOOK EVENTS (admin only)
CREATE POLICY "webhook_events_admin_all" ON webhook_events FOR ALL USING (get_my_role() = 'admin');

-- CRON JOB LOGS (admin only)
CREATE POLICY "cron_logs_admin_all" ON cron_job_logs FOR ALL USING (get_my_role() = 'admin');
