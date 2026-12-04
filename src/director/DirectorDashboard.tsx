import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { directorService } from "../services/directorService";

import type { ManagedTournament } from "../services/tournamentStaffService";

type LoadStatus = "loading" | "success" | "error";

type TournamentRecord = ManagedTournament & {
  [key: string]: unknown;
};

const getValue = (tournament: TournamentRecord, keys: string[]): string => {
  for (const key of keys) {
    const value = tournament[key];

    if (typeof value === "string" || typeof value === "number") {
      return String(value);
    }
  }

  return "";
};

const getTournamentName = (tournament: TournamentRecord) =>
  getValue(tournament, ["name", "title", "tournamentName"]) ||
  "Untitled Tournament";

const getTournamentId = (tournament: TournamentRecord) =>
  getValue(tournament, ["_id", "id", "tournamentId"]);

const getTournamentStatus = (tournament: TournamentRecord) =>
  getValue(tournament, ["status", "tournamentStatus"]).toLowerCase();

const getStatusLabel = (status: string) => {
  if (["active", "ongoing", "in_progress", "started"].includes(status)) {
    return "Active";
  }

  if (["completed", "finished", "closed"].includes(status)) {
    return "Completed";
  }

  if (["upcoming", "scheduled", "pending"].includes(status)) {
    return "Upcoming";
  }

  return status ? status.replace(/_/g, " ") : "Not specified";
};

const getStatusStyle = (status: string) => {
  if (["active", "ongoing", "in_progress", "started"].includes(status)) {
    return "bg-green-500/10 text-green-400 border-green-500/20";
  }

  if (["completed", "finished", "closed"].includes(status)) {
    return "bg-blue-500/10 text-blue-400 border-blue-500/20";
  }

  if (["upcoming", "scheduled", "pending"].includes(status)) {
    return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
  }

  return "bg-slate-700/50 text-slate-300 border-slate-600";
};

const formatDate = (date: string) => {
  if (!date) return "Date not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date not available";
  }

  return parsedDate.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

function StatCard({
  title,
  value,
  description,
  icon,
  iconStyle,
}: {
  title: string;
  value: number;
  description: string;
  icon: string;
  iconStyle: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 transition hover:border-slate-700">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-400">{title}</p>

          <h3 className="mt-3 text-3xl font-bold text-white">{value}</h3>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${iconStyle}`}
        >
          {icon}
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-500">{description}</p>
    </div>
  );
}

export default function DirectorDashboard() {
  const [tournaments, setTournaments] = useState<ManagedTournament[]>([]);

  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");

  const [errorMessage, setErrorMessage] = useState("");

  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let mounted = true;

    const fetchDashboard = async () => {
      setLoadStatus("loading");
      setErrorMessage("");

      try {
        const response = await directorService.getMyTournaments();

        if (mounted) {
          setTournaments(response);
          setLoadStatus("success");
        }
      } catch (error) {
        console.error("Director dashboard loading failed:", error);

        if (mounted) {
          setErrorMessage("Unable to load your tournaments. Please try again.");

          setLoadStatus("error");
        }
      }
    };

    fetchDashboard();

    return () => {
      mounted = false;
    };
  }, [retry]);

  const records = tournaments as TournamentRecord[];

  const activeTournaments = records.filter((tournament) =>
    ["active", "ongoing", "in_progress", "started"].includes(
      getTournamentStatus(tournament),
    ),
  );

  const completedTournaments = records.filter((tournament) =>
    ["completed", "finished", "closed"].includes(
      getTournamentStatus(tournament),
    ),
  );

  const now = new Date().getTime();

  const upcomingTournaments = records.filter((tournament) => {
    const status = getTournamentStatus(tournament);

    if (["upcoming", "scheduled", "pending"].includes(status)) {
      return true;
    }

    if (
      [
        "active",
        "ongoing",
        "in_progress",
        "started",
        "completed",
        "finished",
        "closed",
      ].includes(status)
    ) {
      return false;
    }

    const startDate = getValue(tournament, ["startDate"]);

    if (!startDate) return false;

    const startTimestamp = new Date(startDate).getTime();

    return !Number.isNaN(startTimestamp) && startTimestamp > now;
  });

  if (loadStatus === "loading") {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />

        <p className="mt-5 text-sm text-slate-400">
          Loading your director dashboard...
        </p>
      </div>
    );
  }

  if (loadStatus === "error") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
          <div className="text-4xl">⚠️</div>

          <h2 className="mt-4 text-xl font-bold text-white">
            Dashboard unavailable
          </h2>

          <p className="mt-3 text-sm text-slate-400">{errorMessage}</p>

          <button
            onClick={() => setRetry((previous) => previous + 1)}
            className="mt-6 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome section */}
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-blue-400">
            TOURNAMENT MANAGEMENT
          </p>

          <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            Director Dashboard
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Welcome to your tournament management workspace.
          </p>
        </div>

        <Link
          to="/director/tournaments"
          className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          View My Tournaments
          <span className="ml-2">→</span>
        </Link>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Tournaments"
          value={tournaments.length}
          description="All assigned tournaments"
          icon="🏆"
          iconStyle="bg-blue-500/10"
        />

        <StatCard
          title="Active Tournaments"
          value={activeTournaments.length}
          description="Currently in progress"
          icon="⚡"
          iconStyle="bg-green-500/10"
        />

        <StatCard
          title="Upcoming Tournaments"
          value={upcomingTournaments.length}
          description="Scheduled or pending"
          icon="📅"
          iconStyle="bg-yellow-500/10"
        />

        <StatCard
          title="Completed Tournaments"
          value={completedTournaments.length}
          description="Successfully completed"
          icon="✓"
          iconStyle="bg-purple-500/10"
        />
      </section>

      {/* Quick actions */}
      <section>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-white">Quick Management</h2>

          <p className="mt-1 text-sm text-slate-400">
            Quickly access your tournament management tools.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              title: "Manage Teams",
              description: "View tournament teams",
              icon: "👥",
              path: "/director/teams",
            },
            {
              title: "Fixtures",
              description: "Manage match schedules",
              icon: "📅",
              path: "/director/fixtures",
            },
            {
              title: "Match Results",
              description: "Review match results",
              icon: "📊",
              path: "/director/results",
            },
            {
              title: "Reports",
              description: "View tournament reports",
              icon: "📈",
              path: "/director/reports",
            },
          ].map((action) => (
            <Link
              key={action.path}
              to={action.path}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-5 transition hover:-translate-y-1 hover:border-blue-500/50 hover:bg-slate-800"
            >
              <div className="text-3xl">{action.icon}</div>

              <h3 className="mt-4 text-sm font-bold text-white">
                {action.title}
              </h3>

              <p className="mt-2 text-xs text-slate-400">
                {action.description}
              </p>

              <p className="mt-4 text-sm font-semibold text-blue-400">Open →</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent tournaments */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-800 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-white">My Tournaments</h2>

            <p className="mt-1 text-sm text-slate-400">
              Tournaments assigned to your account.
            </p>
          </div>

          <Link
            to="/director/tournaments"
            className="text-sm font-semibold text-blue-400 hover:text-blue-300"
          >
            View All →
          </Link>
        </div>

        {records.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="text-5xl">🏆</div>

            <h3 className="mt-4 text-lg font-semibold text-white">
              No tournaments assigned yet
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm text-slate-400">
              Once you are assigned to a tournament, it will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {records.slice(0, 5).map((tournament, index) => {
              const id = getTournamentId(tournament);
              const name = getTournamentName(tournament);
              const status = getTournamentStatus(tournament);

              const startDate = getValue(tournament, [
                "startDate",
                "start_date",
              ]);

              const endDate = getValue(tournament, ["endDate", "end_date"]);

              return (
                <div
                  key={id || index}
                  className="flex flex-col justify-between gap-4 p-5 transition hover:bg-slate-800/50 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-2xl">
                      🏆
                    </div>

                    <div>
                      <h3 className="font-semibold text-white">{name}</h3>

                      <p className="mt-1 text-xs text-slate-400">
                        {formatDate(startDate)}
                        {endDate ? ` — ${formatDate(endDate)}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <span
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${getStatusStyle(
                        status,
                      )}`}
                    >
                      {getStatusLabel(status)}
                    </span>

                    {id ? (
                      <Link
                        to={`/director/tournaments/${id}`}
                        className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 transition hover:border-blue-500 hover:text-blue-400"
                      >
                        Manage →
                      </Link>
                    ) : (
                      <span className="text-xs text-slate-500">
                        Details unavailable
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Footer */}
      <div className="border-t border-slate-800 pt-5 text-center">
        <p className="text-xs text-slate-500">
          Tournament Director Management Portal
        </p>
      </div>
    </div>
  );
}
