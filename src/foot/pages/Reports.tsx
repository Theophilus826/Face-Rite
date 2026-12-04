
export default function Reports() {
  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Reports & Analytics</h1>
        <p className="mt-1 text-sm text-slate-500">
          View tournament performance and financial reports.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["Team Reports", "View team registration statistics."],
          ["Match Reports", "Review match results and fixtures."],
          ["Financial Reports", "Monitor revenue and payments."],
          ["User Reports", "Analyze registered users."],
          ["Tournament Reports", "Track tournament performance."],
          ["Export Reports", "Download administrative reports."],
        ].map(([title, description]) => (
          <div key={title} className="rounded-2xl border bg-white p-5">
            <h2 className="font-bold">{title}</h2>
            <p className="mt-2 text-sm text-slate-500">{description}</p>
            <button className="mt-5 text-sm font-semibold text-emerald-600">
              View Report →
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
