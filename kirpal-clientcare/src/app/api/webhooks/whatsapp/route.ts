// WhatsApp webhook verification and message handling
import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookToken } from "@/lib/whatsapp";

// GET — webhook verification
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token && await verifyWebhookToken(token)) {
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

// POST — receive messages
export async function POST(request: NextRequest) {
  // For now, just acknowledge
  return NextResponse.json({ received: true });
}
