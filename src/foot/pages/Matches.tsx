
export default function Matches() {
  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex flex-wrap justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Matches Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Schedule, manage and monitor tournament matches.
          </p>
        </div>

        <button className="rounded-xl bg-emerald-600 px-5 py-3 text-white">
          + Schedule Match
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Total Matches", "32"],
          ["Completed", "12"],
          ["Upcoming", "20"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <h2 className="mt-2 text-3xl font-bold">{value}</h2>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border bg-white p-5">
        <h2 className="mb-5 font-bold">Match Fixtures</h2>

        {[
          ["Sample FC", "United FC", "2 - 1", "Completed"],
          ["City FC", "Rangers FC", "VS", "Upcoming"],
          ["Lions FC", "Eagles FC", "VS", "Upcoming"],
        ].map(([home, away, score, status]) => (
          <div key={home} className="flex flex-wrap items-center justify-between gap-4 border-b py-5 last:border-0">
            <div className="font-semibold">{home}</div>
            <div className="rounded-lg bg-slate-100 px-5 py-2 font-bold">
              {score}
            </div>
            <div className="font-semibold">{away}</div>
            <span className="text-sm text-emerald-600">{status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
