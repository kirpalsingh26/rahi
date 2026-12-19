export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reports</h1>
        <p className="text-gray-500 text-sm mt-1">Business analytics and insights</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border bg-card p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Revenue Overview</h3>
          <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
            Connect Supabase and payment data to view charts
          </div>
        </div>
        <div className="rounded-xl border bg-card p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Subscription Status</h3>
          <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
            Subscription breakdown chart
          </div>
        </div>
      </div>
    </div>
  );
}
