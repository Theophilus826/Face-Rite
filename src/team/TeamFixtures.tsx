import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock,
  MapPin,
  RefreshCw,
  Search,
  Shield,
  Trophy,
} from "lucide-react";

import { useTeam } from "./TeamContext";
import {
  teamService,
  type TeamFixture,
} from "../services/teamService";

const getTeamName = (team: TeamFixture["homeTeam"]) => {
  if (!team) return "Team TBD";
  if (typeof team === "string") return team;
  return team.teamName || "Team TBD";
};

const formatRound = (round: string) =>
  round?.replaceAll("_", " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  ) || "Unknown";

const formatDate = (date?: string | null) => {
  if (!date) return "Date not set";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Invalid date";
  return parsed.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const statusStyle = (status: string) => {
  const normalized = status.toLowerCase();
  if (normalized === "completed") return "bg-emerald-100 text-emerald-700";
  if (normalized === "live") return "bg-red-100 text-red-700";
  if (normalized === "postponed") return "bg-amber-100 text-amber-700";
  if (normalized === "cancelled") return "bg-slate-200 text-slate-700";
  if (normalized === "walkover") return "bg-purple-100 text-purple-700";
  return "bg-blue-100 text-blue-700";
};

export default function TeamFixtures() {
  const { selectedTeamId, selectedTeam } = useTeam();
  const [fixtures, setFixtures] = useState<TeamFixture[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tournamentFilter, setTournamentFilter] = useState("all");

  const loadFixtures = useCallback(async () => {
    if (!selectedTeamId) {
      setFixtures([]);
      return;
    }

    try {
      setLoading(true);
      setError("");
      setFixtures(await teamService.getFixtures(selectedTeamId));
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load team fixtures."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedTeamId]);

  useEffect(() => {
    void loadFixtures();
  }, [loadFixtures]);

  const tournaments = useMemo(() => {
    const unique = new Map<string, string>();
    fixtures.forEach((fixture) => {
      if (fixture.tournament?._id) {
        unique.set(
          fixture.tournament._id,
          fixture.tournament.name
        );
      }
    });
    return [...unique.entries()];
  }, [fixtures]);

  const visibleFixtures = useMemo(
    () =>
      fixtures.filter((fixture) => {
        const query = search.trim().toLowerCase();
        const matchesSearch =
          !query ||
          [
            getTeamName(fixture.homeTeam),
            getTeamName(fixture.awayTeam),
            fixture.tournament?.name || "",
            fixture.venue || "",
            formatRound(fixture.round),
          ].some((value) => value.toLowerCase().includes(query));
        const matchesStatus =
          statusFilter === "all" ||
          fixture.status.toLowerCase() === statusFilter;
        const matchesTournament =
          tournamentFilter === "all" ||
          fixture.tournament?._id === tournamentFilter;
        return matchesSearch && matchesStatus && matchesTournament;
      }),
    [fixtures, search, statusFilter, tournamentFilter]
  );

  if (!selectedTeamId) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <CalendarDays className="mx-auto text-slate-400" size={36} />
        <h2 className="mt-3 font-bold text-slate-800">Select a team</h2>
        <p className="mt-1 text-sm text-slate-500">
          Choose a team before viewing fixtures.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-blue-600">
            TEAM MANAGEMENT
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Fixtures
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            All fixtures and results for {selectedTeam?.name || "your team"}.
          </p>
        </div>
        <button
          onClick={() => void loadFixtures()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_180px_220px]">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search opponents, tournament or venue..."
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-3 text-sm"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="scheduled">Scheduled</option>
            <option value="live">Live</option>
            <option value="completed">Completed</option>
            <option value="postponed">Postponed</option>
            <option value="cancelled">Cancelled</option>
            <option value="walkover">Walkover</option>
          </select>
          <select
            value={tournamentFilter}
            onChange={(event) => setTournamentFilter(event.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-3 text-sm"
          >
            <option value="all">All tournaments</option>
            {tournaments.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-72 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
          <RefreshCw className="mr-2 animate-spin text-blue-600" size={18} />
          Loading fixtures...
        </div>
      ) : visibleFixtures.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <CalendarDays className="mx-auto text-slate-300" size={38} />
          <h3 className="mt-3 font-semibold text-slate-800">
            No fixtures found
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Fixtures appear after matches are created for approved tournament entries.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {visibleFixtures.map((fixture) => (
            <article
              key={fixture._id}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                    Match {fixture.matchNumber}
                  </span>
                  <span className="text-sm font-semibold text-slate-500">
                    {formatRound(fixture.round)}
                  </span>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(
                    fixture.status
                  )}`}
                >
                  {fixture.status}
                </span>
              </div>

              {fixture.tournament?.name && (
                <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-blue-600">
                  <Trophy size={16} />
                  {fixture.tournament.name}
                </div>
              )}

              <div className="mt-5 grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
                <TeamName
                  name={getTeamName(fixture.homeTeam)}
                  align="right"
                />
                <div className="min-w-24 text-center">
                  {["completed", "walkover"].includes(
                    fixture.status.toLowerCase()
                  ) ? (
                    <p className="text-2xl font-black text-slate-900">
                      {fixture.homeScore ?? 0}
                      <span className="mx-2 text-slate-300">-</span>
                      {fixture.awayScore ?? 0}
                    </p>
                  ) : (
                    <span className="text-sm font-bold text-slate-400">
                      VS
                    </span>
                  )}
                </div>
                <TeamName
                  name={getTeamName(fixture.awayTeam)}
                  align="left"
                />
              </div>

              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Clock size={14} />
                  {formatDate(fixture.scheduledAt)}
                </span>
                {fixture.venue && (
                  <span className="flex items-center gap-1.5">
                    <MapPin size={14} />
                    {fixture.venue}
                  </span>
                )}
                {fixture.durationMinutes && (
                  <span>{fixture.durationMinutes} minutes</span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function TeamName({
  name,
  align,
}: {
  name: string;
  align: "left" | "right";
}) {
  return (
    <div
      className={`flex items-center gap-2 ${
        align === "right"
          ? "justify-end sm:text-right"
          : "justify-start sm:text-left"
      }`}
    >
      <Shield size={19} className="shrink-0 text-slate-300" />
      <span className="font-bold text-slate-900">{name}</span>
    </div>
  );
}
