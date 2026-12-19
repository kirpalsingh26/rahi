export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Integration Settings</h1>
        <p className="text-gray-500 text-sm mt-1">Configure external service integrations</p>
      </div>
      <div className="grid gap-4 max-w-2xl">
        {[
          { name: "Hostinger API", status: "Configure HOSTINGER_API_TOKEN in .env.local", env: "HOSTINGER_API_TOKEN" },
          { name: "Razorpay", status: "Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET", env: "RAZORPAY_KEY_ID" },
          { name: "Resend (Email)", status: "Configure RESEND_API_KEY in .env.local", env: "RESEND_API_KEY" },
          { name: "Meta WhatsApp", status: "Configure META_WHATSAPP_TOKEN in .env.local", env: "META_WHATSAPP_TOKEN" },
        ].map((integration) => (
          <div key={integration.name} className="rounded-xl border bg-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">{integration.name}</h3>
                <p className="text-sm text-gray-500 mt-1">{integration.status}</p>
              </div>
              <div className="text-xs font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-gray-600 dark:text-gray-400">
                {integration.env}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
