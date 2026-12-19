// Hostinger API integration — server-side only
// https://developers.hostinger.com/

const HOSTINGER_API_BASE = "https://api.hostinger.com/v1";

function getHostingerHeaders() {
  return {
    Authorization: `Bearer ${process.env.HOSTINGER_API_TOKEN}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

export interface HostingerVHost {
  id: string;
  domain: string;
  status: string;
  plan: string;
  expiry_date: string;
  created_at: string;
}

export interface HostingerSubscription {
  id: string;
  status: string;
  plan_name: string;
  price: number;
  currency: string;
  billing_period: string;
  expires_at: string;
  domain?: string;
}

export async function listHostingerVHosts(): Promise<HostingerVHost[]> {
  const response = await fetch(`${HOSTINGER_API_BASE}/vhosts`, {
    headers: getHostingerHeaders(),
    next: { revalidate: 300 }, // cache 5 min
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || `Hostinger API error: ${response.status}`);
  }

  const data = await response.json();
  return data.data || data;
}

export async function getHostingerVHost(vhostId: string): Promise<HostingerVHost> {
  const response = await fetch(`${HOSTINGER_API_BASE}/vhosts/${vhostId}`, {
    headers: getHostingerHeaders(),
  });

  if (!response.ok) throw new Error(`Hostinger VHost not found: ${vhostId}`);
  const data = await response.json();
  return data.data || data;
}

export async function listHostingerSubscriptions(): Promise<HostingerSubscription[]> {
  const response = await fetch(`${HOSTINGER_API_BASE}/subscriptions`, {
    headers: getHostingerHeaders(),
    next: { revalidate: 300 },
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || `Hostinger API error: ${response.status}`);
  }

  const data = await response.json();
  return data.data || data;
}

export async function renewHostingerSubscription(subscriptionId: string): Promise<{
  success: boolean;
  new_expiry?: string;
  message?: string;
  manual_required?: boolean;
}> {
  // Attempt API-based renewal
  const response = await fetch(
    `${HOSTINGER_API_BASE}/subscriptions/${subscriptionId}/renew`,
    {
      method: "POST",
      headers: getHostingerHeaders(),
    }
  );

  if (response.status === 404 || response.status === 405) {
    // Automatic renewal not supported for this subscription type
    return {
      success: false,
      manual_required: true,
      message: "Automatic renewal not supported — manual renewal required via hPanel.",
    };
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    return {
      success: false,
      message: err.message || `Renewal failed: ${response.status}`,
    };
  }

  const data = await response.json();
  return {
    success: true,
    new_expiry: data.expires_at || data.new_expiry_date,
    message: "Subscription renewed successfully.",
  };
}

export async function syncHostingerData(vhostId: string): Promise<HostingerVHost | null> {
  try {
    return await getHostingerVHost(vhostId);
  } catch {
    return null;
  }
}
