
import { useState } from "react";

export default function Teams() {
  const [search, setSearch] = useState("");

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Teams Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage registered tournament teams.
          </p>
        </div>

        <button className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700">
          + Add Team
        </button>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {[
          ["Total Teams", "24"],
          ["Approved Teams", "18"],
          ["Pending Approval", "6"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">
              {value}
            </h2>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border bg-white p-5">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search teams..."
          className="mb-5 w-full rounded-xl border px-4 py-3 outline-none focus:border-emerald-500"
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-4">Team</th>
                <th className="p-4">Captain</th>
                <th className="p-4">Players</th>
                <th className="p-4">Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t">
                <td className="p-4 font-semibold">Sample FC</td>
                <td className="p-4">John Doe</td>
                <td className="p-4">18</td>
                <td className="p-4">
                  <span className="rounded-full bg-green-100 px-3 py-1 text-green-700">
                    Approved
                  </span>
                </td>
                <td className="p-4">
                  <button className="text-emerald-600">View</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
