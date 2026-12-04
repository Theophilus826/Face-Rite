
import { useState } from "react";

export default function Settings() {
  const [settings, setSettings] = useState({
    tournamentName: "Football Cup",
    registrationOpen: true,
    maintenanceMode: false,
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">System Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure your football tournament management system.
        </p>
      </div>

      <div className="max-w-3xl rounded-2xl border bg-white p-6">
        <h2 className="mb-5 font-bold">General Configuration</h2>

        <label className="mb-2 block text-sm font-medium">
          Tournament Name
        </label>

        <input
          value={settings.tournamentName}
          onChange={(e) =>
            setSettings({
              ...settings,
              tournamentName: e.target.value,
            })
          }
          className="mb-6 w-full rounded-xl border px-4 py-3 outline-none focus:border-emerald-500"
        />

        <div className="space-y-5">
          <label className="flex items-center justify-between">
            <span className="text-sm font-medium">Registration Open</span>
            <input
              type="checkbox"
              checked={settings.registrationOpen}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  registrationOpen: e.target.checked,
                })
              }
              className="h-5 w-5 accent-emerald-600"
            />
          </label>

          <label className="flex items-center justify-between">
            <span className="text-sm font-medium">Maintenance Mode</span>
            <input
              type="checkbox"
              checked={settings.maintenanceMode}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  maintenanceMode: e.target.checked,
                })
              }
              className="h-5 w-5 accent-emerald-600"
            />
          </label>
        </div>

        <button className="mt-8 rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700">
          Save Settings
        </button>
      </div>
    </div>
  );
}
