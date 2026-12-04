
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  Users,
  Trophy,
  CalendarDays,
  ArrowLeftRight,
  TrendingUp,
  RefreshCw,
  AlertCircle,
  Clock,
  MapPin,
  Shield,
} from "lucide-react";

import {
  getTeamServiceErrorMessage,
  teamService,
  type TeamDashboard as TeamDashboardData,
} from "../services/teamService";

import { useTeam } from "./TeamContext";

// ========================================
// STATISTICS CONFIGURATION
// ========================================

const statConfig = [
  {
    key: "totalPlayers",
    title: "Total Players",
    description: "Active registered players",
    icon: Users,
    color: "bg-blue-100 text-blue-600",
  },
  {
    key: "tournaments",
    title: "Tournaments",
    description: "Approved competitions",
    icon: Trophy,
    color: "bg-purple-100 text-purple-600",
  },
  {
    key: "upcomingMatches",
    title: "Upcoming Matches",
    description: "Scheduled fixtures",
    icon: CalendarDays,
    color: "bg-green-100 text-green-600",
  },
  {
    key: "pendingTransfers",
    title: "Pending Transfers",
    description: "Awaiting decisions",
    icon: ArrowLeftRight,
    color: "bg-orange-100 text-orange-600",
  },
] as const;

// ========================================
// TEAM DASHBOARD
// ========================================

export default function TeamDashboard() {
  // ========================================
  // SHARED TEAM CONTEXT
  // ========================================

  const {
    teams,
    selectedTeamId,
    selectedTeam,
    setSelectedTeamId,
    loadingTeams,
    teamError,
    refreshTeams,
  } = useTeam();

  // ========================================
  // LOCAL DASHBOARD STATE
  // ========================================

  const [dashboard, setDashboard] =
    useState<TeamDashboardData | null>(null);

  const [loadingDashboard, setLoadingDashboard] =
    useState(false);

  const [error, setError] = useState("");

  // Used to prevent outdated API responses
  // from replacing the currently selected team's data.
  const requestId = useRef(0);

  // ========================================
  // LOAD SELECTED TEAM DASHBOARD
  // ========================================

  const loadDashboard = useCallback(async () => {
    const currentRequest = ++requestId.current;

    if (!selectedTeamId) {
      setDashboard(null);
      setError("");
      setLoadingDashboard(false);
      return;
    }

    try {
      setLoadingDashboard(true);
      setError("");

      const result =
        await teamService.getDashboard(selectedTeamId);

      // Ignore outdated requests.
      if (currentRequest !== requestId.current) {
        return;
      }

      setDashboard(result);
    } catch (err: unknown) {
      if (currentRequest !== requestId.current) {
        return;
      }

      console.error("Dashboard error:", err);

      setDashboard(null);
      setError(
        getTeamServiceErrorMessage(
          err,
          "Unable to load team dashboard."
        )
      );
    } finally {
      if (currentRequest === requestId.current) {
        setLoadingDashboard(false);
      }
    }
  }, [selectedTeamId]);

  // Automatically reload whenever the selected team changes.
  useEffect(() => {
    loadDashboard();

    return () => {
      // Invalidate requests from the previous selection.
      requestId.current += 1;
    };
  }, [loadDashboard]);

  // ========================================
  // FORMAT DATE
  // ========================================

  const formatDate = (date?: string) => {
    if (!date) {
      return "Date unavailable";
    }

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "Date unavailable";
    }

    return parsed.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const stats = dashboard?.stats;

  // ========================================
  // LOADING TEAMS
  // ========================================

  if (loadingTeams) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={28}
            className="mx-auto animate-spin text-blue-600"
          />

          <p className="mt-3 text-sm text-slate-500">
            Loading your teams...
          </p>
        </div>
      </div>
    );
  }

  // ========================================
  // TEAM LOADING ERROR
  // ========================================

  if (teamError && teams.length === 0) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
        <AlertCircle
          size={36}
          className="mx-auto text-red-500"
        />

        <h2 className="mt-4 text-lg font-bold text-red-800">
          Unable to load your teams
        </h2>

        <p className="mt-2 text-sm text-red-700">
          {teamError}
        </p>

        <button
          onClick={refreshTeams}
          className="mt-5 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  // ========================================
  // NO TEAMS
  // ========================================

  if (teams.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <Shield
          size={40}
          className="mx-auto text-slate-400"
        />

        <h2 className="mt-4 text-xl font-bold text-slate-900">
          No team registered yet
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Register a team or wait until you are added as
          an accepted team member.
        </p>

        <Link
          to="/team/register"
          className="mt-6 inline-block rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Register Your Team
        </Link>
      </div>
    );
  }

  // ========================================
  // MAIN DASHBOARD
  // ========================================

  return (
    <div className="space-y-8">

      {/* ========================================
          PAGE HEADER
      ======================================== */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-blue-600">
            TEAM MANAGEMENT
          </p>

          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            Team Dashboard
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Welcome to your team management portal.
            Manage players, staff, tournaments and matches.
          </p>
        </div>

        {/* TEAM SELECTOR */}

        {teams.length > 1 && (
          <div className="w-full sm:w-64">
            <label
              htmlFor="team-selector"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Select Team
            </label>

            <select
              id="team-selector"
              value={selectedTeamId}
              onChange={(e) =>
                setSelectedTeamId(e.target.value)
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {teams.map((team) => (
                <option key={team._id} value={team._id}>
                  {team.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* ========================================
          SELECTED TEAM
      ======================================== */}

      {selectedTeam && (
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-blue-50">
            {selectedTeam.logo ? (
              <img
                src={selectedTeam.logo}
                alt={selectedTeam.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <Shield className="text-blue-600" />
            )}
          </div>

          <div>
            <h2 className="font-bold text-slate-900">
              {selectedTeam.name}
            </h2>

            <p className="text-xs text-slate-500">
              {selectedTeam.membership?.role || "Team member"}

              {selectedTeam.city
                ? ` • ${selectedTeam.city}`
                : ""}
            </p>
          </div>

          <button
            onClick={loadDashboard}
            disabled={loadingDashboard}
            className="ml-auto rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            title="Refresh dashboard"
            aria-label="Refresh dashboard"
          >
            <RefreshCw
              size={17}
              className={
                loadingDashboard ? "animate-spin" : ""
              }
            />
          </button>
        </div>
      )}

      {/* ========================================
          DASHBOARD ERROR
      ======================================== */}

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-center gap-2 text-sm text-red-700">
            <AlertCircle size={19} />
            <span>{error}</span>
          </div>

          <button
            onClick={loadDashboard}
            className="text-sm font-semibold text-red-700 underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* ========================================
          STATISTICS
      ======================================== */}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statConfig.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.key}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">
                    {stat.title}
                  </p>

                  <h2 className="mt-3 text-3xl font-bold text-slate-900">
                    {loadingDashboard
                      ? "..."
                      : (
                          stats?.[stat.key] ?? 0
                        ).toLocaleString()}
                  </h2>
                </div>

                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.color}`}
                >
                  <Icon size={24} />
                </div>
              </div>

              <p className="mt-4 text-xs text-slate-400">
                {stat.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* ========================================
          OVERVIEW AND QUICK ACTIONS
      ======================================== */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* TEAM OVERVIEW */}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Team Overview
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your team's performance at a glance.
              </p>
            </div>

            <TrendingUp className="text-blue-600" />
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">

            <div className="rounded-xl bg-blue-50 p-4">
              <Users className="text-blue-600" />

              <p className="mt-3 text-2xl font-bold text-slate-900">
                {stats?.totalPlayers ?? 0}
              </p>

              <p className="text-xs text-slate-500">
                Active Players
              </p>
            </div>

            <div className="rounded-xl bg-purple-50 p-4">
              <Trophy className="text-purple-600" />

              <p className="mt-3 text-2xl font-bold text-slate-900">
                {stats?.tournaments ?? 0}
              </p>

              <p className="text-xs text-slate-500">
                Tournaments
              </p>
            </div>

            <div className="rounded-xl bg-green-50 p-4">
              <CalendarDays className="text-green-600" />

              <p className="mt-3 text-2xl font-bold text-slate-900">
                {stats?.upcomingMatches ?? 0}
              </p>

              <p className="text-xs text-slate-500">
                Upcoming Matches
              </p>
            </div>

            <div className="rounded-xl bg-orange-50 p-4">
              <ArrowLeftRight className="text-orange-600" />

              <p className="mt-3 text-2xl font-bold text-slate-900">
                {stats?.pendingTransfers ?? 0}
              </p>

              <p className="text-xs text-slate-500">
                Pending Transfers
              </p>
            </div>

          </div>
        </div>

        {/* QUICK ACTIONS */}

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Quick Actions
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Manage your team quickly.
          </p>

          <div className="mt-6 space-y-3">
            <Link
              to="/team/players/new"
              className="block rounded-xl bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-blue-700"
            >
              Register New Player
            </Link>

            <Link
              to="/team/staff"
              className="block rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Manage Team Staff
            </Link>

            <Link
              to="/team/tournaments"
              className="block rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Explore Tournaments
            </Link>

            <Link
              to="/team/fixtures"
              className="block rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              View Fixtures
            </Link>
          </div>
        </div>

      </div>

      {/* ========================================
          UPCOMING FIXTURES
      ======================================== */}

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Upcoming Matches
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Your team's next scheduled fixtures.
            </p>
          </div>

          <Link
            to="/team/fixtures"
            className="text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            View all
          </Link>
        </div>

        {loadingDashboard ? (
          <div className="py-12 text-center text-sm text-slate-400">
            Loading fixtures...
          </div>
        ) : dashboard?.upcomingFixtures?.length ? (
          <div className="mt-5 divide-y divide-slate-100">
            {dashboard.upcomingFixtures.map((fixture) => (
              <div
                key={fixture._id}
                className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-xs font-semibold uppercase text-blue-600">
                    {fixture.tournament?.name || "Tournament"}
                    {" • "}
                    {fixture.round?.replaceAll("_", " ")}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-2 font-semibold text-slate-800">
                    <span>
                      {fixture.homeTeam?.teamName || "Home team"}
                    </span>

                    <span className="text-slate-400">
                      vs
                    </span>

                    <span>
                      {fixture.awayTeam?.teamName || "Away team"}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock size={13} />
                      {formatDate(fixture.scheduledAt)}
                    </span>

                    {fixture.venue && (
                      <span className="flex items-center gap-1">
                        <MapPin size={13} />
                        {fixture.venue}
                      </span>
                    )}
                  </div>
                </div>

                <span className="w-fit rounded-full bg-green-50 px-3 py-1 text-xs font-semibold capitalize text-green-700">
                  {fixture.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center">
            <CalendarDays
              size={32}
              className="mx-auto text-slate-300"
            />

            <p className="mt-3 font-semibold text-slate-700">
              No upcoming matches
            </p>

            <p className="mt-1 text-sm text-slate-400">
              Your scheduled fixtures will appear here.
            </p>
          </div>
        )}
      </div>

      {/* ========================================
          RECENT ACTIVITIES
      ======================================== */}

      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8">
        <h2 className="text-lg font-bold text-slate-900">
          Recent Activities
        </h2>

        {dashboard?.recentActivities?.length ? (
          <div className="mt-5 space-y-4">
            {dashboard.recentActivities.map((activity) => (
              <div
                key={activity._id}
                className="border-b border-slate-100 pb-4 last:border-0"
              >
                <p className="font-semibold text-slate-800">
                  {activity.title}
                </p>

                {activity.description && (
                  <p className="mt-1 text-sm text-slate-500">
                    {activity.description}
                  </p>
                )}

                <p className="mt-2 text-xs text-slate-400">
                  {formatDate(activity.createdAt)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center">
            <CalendarDays
              size={32}
              className="mx-auto text-slate-400"
            />

            <h3 className="mt-3 font-semibold text-slate-800">
              No recent activities
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Your team's recent activities will appear here.
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
