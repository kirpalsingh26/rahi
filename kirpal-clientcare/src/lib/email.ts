// Resend email integration

interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
}

export async function sendEmail(options: SendEmailOptions): Promise<boolean> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `${process.env.RESEND_FROM_NAME} <${process.env.RESEND_FROM_EMAIL}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      reply_to: options.replyTo,
    }),
  });

  return response.ok;
}

export function buildExpiryReminderEmail(params: {
  clientName: string;
  domain: string;
  expiryDate: string;
  daysLeft: number;
  invoiceUrl?: string;
}): { subject: string; html: string } {
  const urgency = params.daysLeft <= 7 ? "🚨 URGENT: " : params.daysLeft <= 15 ? "⚠️ " : "";
  const subject = `${urgency}Hosting Renewal Reminder — ${params.domain} expires in ${params.daysLeft} days`;

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1a1a1a; margin: 0; padding: 0; background: #f8f9fa; }
  .container { max-width: 600px; margin: 40px auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
  .header { background: linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%); padding: 40px 32px; text-align: center; }
  .header h1 { color: white; margin: 0; font-size: 24px; font-weight: 700; }
  .header p { color: rgba(255,255,255,0.8); margin: 8px 0 0; font-size: 14px; }
  .body { padding: 40px 32px; }
  .alert { background: ${params.daysLeft <= 7 ? '#fef2f2' : params.daysLeft <= 15 ? '#fffbeb' : '#f0f9ff'}; border: 1px solid ${params.daysLeft <= 7 ? '#fca5a5' : params.daysLeft <= 15 ? '#fcd34d' : '#93c5fd'}; border-radius: 8px; padding: 20px; margin-bottom: 24px; text-align: center; }
  .alert .days { font-size: 48px; font-weight: 800; color: ${params.daysLeft <= 7 ? '#dc2626' : params.daysLeft <= 15 ? '#d97706' : '#2563eb'}; line-height: 1; }
  .alert .label { font-size: 14px; color: #6b7280; margin-top: 4px; }
  .details { background: #f8f9fa; border-radius: 8px; padding: 20px; margin-bottom: 24px; }
  .details table { width: 100%; border-collapse: collapse; }
  .details td { padding: 8px 0; font-size: 14px; }
  .details td:first-child { color: #6b7280; }
  .details td:last-child { color: #1a1a1a; font-weight: 600; text-align: right; }
  .btn { display: block; background: #2563eb; color: white; text-decoration: none; text-align: center; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px; margin: 24px 0; }
  .footer { padding: 24px 32px; border-top: 1px solid #e5e7eb; text-align: center; color: #9ca3af; font-size: 12px; }
</style></head>
<body>
<div class="container">
  <div class="header">
    <h1>Kirpal ClientCare</h1>
    <p>Hosting &amp; Maintenance Management</p>
  </div>
  <div class="body">
    <p>Hello ${params.clientName},</p>
    <p>Your hosting subscription for <strong>${params.domain}</strong> is expiring soon.</p>
    <div class="alert">
      <div class="days">${params.daysLeft}</div>
      <div class="label">days until expiry</div>
    </div>
    <div class="details">
      <table>
        <tr><td>Domain</td><td>${params.domain}</td></tr>
        <tr><td>Expiry Date</td><td>${params.expiryDate}</td></tr>
        <tr><td>Status</td><td>${params.daysLeft <= 0 ? '🔴 Expired' : params.daysLeft <= 7 ? '🔴 Critical' : params.daysLeft <= 15 ? '🟡 Warning' : '🟢 Upcoming'}</td></tr>
      </table>
    </div>
    <p>To avoid any service disruption, please renew your hosting subscription at the earliest.</p>
    ${params.invoiceUrl ? `<a href="${params.invoiceUrl}" class="btn">View Renewal Invoice</a>` : ''}
    <p style="font-size:14px;color:#6b7280;">Log in to your client portal to view subscription details and make payments.</p>
    <a href="${process.env.NEXT_PUBLIC_APP_URL}/auth/login" class="btn" style="background:#1e3a5f;">Access Client Portal</a>
  </div>
  <div class="footer">
    <p>Kirpal ClientCare · manage.kirpal.in</p>
    <p>You're receiving this because you're a registered client. <a href="#" style="color:#6b7280;">Manage preferences</a></p>
  </div>
</div>
</body></html>`;

  return { subject, html };
}

export function buildPaymentConfirmationEmail(params: {
  clientName: string;
  invoiceNumber: string;
  amount: string;
  domain: string;
  paymentId: string;
}): { subject: string; html: string } {
  const subject = `Payment Confirmed — Invoice ${params.invoiceNumber}`;
  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  body { font-family: -apple-system, sans-serif; color: #1a1a1a; background: #f8f9fa; }
  .container { max-width: 600px; margin: 40px auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
  .header { background: linear-gradient(135deg, #065f46 0%, #059669 100%); padding: 40px 32px; text-align: center; color: white; }
  .body { padding: 40px 32px; }
  .success { text-align: center; padding: 32px; background: #f0fdf4; border-radius: 12px; margin-bottom: 24px; }
  .success .icon { font-size: 48px; }
  .success .amount { font-size: 36px; font-weight: 800; color: #059669; }
  .details { background: #f8f9fa; border-radius: 8px; padding: 20px; }
  .details table { width: 100%; border-collapse: collapse; }
  .details td { padding: 8px 0; font-size: 14px; border-bottom: 1px solid #e5e7eb; }
  .details tr:last-child td { border: none; }
  .details td:first-child { color: #6b7280; }
  .details td:last-child { font-weight: 600; text-align: right; }
  .footer { padding: 24px; border-top: 1px solid #e5e7eb; text-align: center; color: #9ca3af; font-size: 12px; }
</style></head><body>
<div class="container">
  <div class="header"><h1>Payment Received ✓</h1><p>Kirpal ClientCare</p></div>
  <div class="body">
    <p>Hello ${params.clientName},</p>
    <p>We've successfully received your payment. Your renewal request is now pending administrator approval.</p>
    <div class="success">
      <div class="icon">✅</div>
      <div class="amount">${params.amount}</div>
      <div style="color:#6b7280;margin-top:4px">Payment Confirmed</div>
    </div>
    <div class="details">
      <table>
        <tr><td>Invoice</td><td>${params.invoiceNumber}</td></tr>
        <tr><td>Amount Paid</td><td>${params.amount}</td></tr>
        <tr><td>Domain</td><td>${params.domain}</td></tr>
        <tr><td>Payment ID</td><td style="font-size:12px;font-family:monospace">${params.paymentId}</td></tr>
      </table>
    </div>
    <p style="margin-top:24px;font-size:14px;color:#6b7280;">The administrator will review and approve your renewal request shortly. You'll receive another notification once it's processed.</p>
  </div>
  <div class="footer"><p>Kirpal ClientCare · manage.kirpal.in</p></div>
</div></body></html>`;

  return { subject, html };
}
