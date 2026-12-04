
export default function ActivityLogs() {
  const logs = [
    ["Admin logged in", "Authentication", "Today"],
    ["New team registered", "Teams", "Today"],
    ["Match fixture created", "Matches", "Yesterday"],
    ["Payment received", "Payments", "Yesterday"],
    ["User account updated", "Users", "Yesterday"],
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Activity Logs</h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor activities performed across the system.
        </p>
      </div>

      <div className="rounded-2xl border bg-white p-5">
        <h2 className="mb-5 font-bold">Recent Activities</h2>

        {logs.map(([activity, category, date], index) => (
          <div key={index} className="flex items-center justify-between gap-4 border-b py-4 last:border-0">
            <div>
              <p className="font-semibold text-slate-800">{activity}</p>
              <p className="mt-1 text-xs text-slate-500">{category}</p>
            </div>
            <span className="text-xs text-slate-400">{date}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
