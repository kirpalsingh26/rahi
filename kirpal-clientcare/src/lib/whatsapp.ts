// Meta WhatsApp Cloud API integration — server-side only

const WHATSAPP_API_BASE = "https://graph.facebook.com/v19.0";

async function sendWhatsAppMessage(to: string, body: string): Promise<boolean> {
  const phoneNumberId = process.env.META_WHATSAPP_PHONE_NUMBER_ID!;
  const token = process.env.META_WHATSAPP_TOKEN!;

  // Normalize Indian phone number
  const normalizedPhone = to.replace(/\D/g, "");
  const phone = normalizedPhone.startsWith("91")
    ? normalizedPhone
    : `91${normalizedPhone}`;

  const response = await fetch(`${WHATSAPP_API_BASE}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: phone,
      type: "text",
      text: { preview_url: false, body },
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    console.error("WhatsApp send error:", err);
    return false;
  }

  return true;
}

export async function sendExpiryReminderWhatsApp(params: {
  phone: string;
  clientName: string;
  domain: string;
  daysLeft: number;
  expiryDate: string;
}): Promise<boolean> {
  const urgencyEmoji = params.daysLeft <= 7 ? "🚨" : params.daysLeft <= 15 ? "⚠️" : "📢";
  const message = `${urgencyEmoji} *Hosting Renewal Reminder*

Hello ${params.clientName},

Your hosting for *${params.domain}* expires in *${params.daysLeft} days* (${params.expiryDate}).

Please renew soon to avoid any service interruption.

🔗 Portal: ${process.env.NEXT_PUBLIC_APP_URL}

— Kirpal ClientCare`;

  return sendWhatsAppMessage(params.phone, message);
}

export async function sendPaymentConfirmationWhatsApp(params: {
  phone: string;
  clientName: string;
  amount: string;
  invoiceNumber: string;
  domain: string;
}): Promise<boolean> {
  const message = `✅ *Payment Received*

Hello ${params.clientName},

Payment of *${params.amount}* received for *${params.domain}*.

Invoice: ${params.invoiceNumber}

Your renewal is pending admin approval. We'll notify you once it's processed.

— Kirpal ClientCare`;

  return sendWhatsAppMessage(params.phone, message);
}

export async function verifyWebhookToken(token: string): Promise<boolean> {
  return token === process.env.META_WHATSAPP_VERIFY_TOKEN;
}
