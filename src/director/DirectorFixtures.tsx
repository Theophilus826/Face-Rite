import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  Clock3,
  MapPin,
  RefreshCw,
  Search,
  Trophy,
} from "lucide-react";

import { directorService } from "../services/directorService";
import {
  tournamentMatchService,
  type TournamentMatch,
} from "../services/tournamentMatchService";
import type { ManagedTournament } from "../services/tournamentStaffService";

interface FixtureRow {
  match: TournamentMatch;
  tournamentId: string;
  tournamentName: string;
}

const STATUS_OPTIONS = [
  "pending",
  "scheduled",
  "live",
  "completed",
  "postponed",
  "cancelled",
  "walkover",
];

const STATUS_STYLES: Record<string, string> = {
  pending: "border-slate-600 bg-slate-700/40 text-slate-300",
  scheduled: "border-blue-500/20 bg-blue-500/10 text-blue-300",
  live: "border-red-500/20 bg-red-500/10 text-red-300",
  completed: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
  postponed: "border-amber-500/20 bg-amber-500/10 text-amber-300",
  cancelled: "border-rose-500/20 bg-rose-500/10 text-rose-300",
  walkover: "border-purple-500/20 bg-purple-500/10 text-purple-300",
};

function getErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "response" in error) {
    const response = (error as {
      response?: { data?: { message?: string } };
    }).response;

    if (response?.data?.message) return response.data.message;
  }

  return error instanceof Error ? error.message : "Unable to load fixtures.";
}

function getTeamName(team: TournamentMatch["homeTeam"]): string {
  if (!team) return "To be decided";
  if (typeof team === "string") return team;
  return team.teamName || "To be decided";
}

function formatRound(round: string): string {
  return round.replaceAll("_", " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );
}

function formatDate(date?: string | null): string {
  if (!date) return "Date to be confirmed";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Date to be confirmed";

  return parsed.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function DirectorFixtures() {
  const [tournaments, setTournaments] = useState<ManagedTournament[]>([]);
  const [fixtures, setFixtures] = useState<FixtureRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tournamentFilter, setTournamentFilter] = useState("all");

  const loadFixtures = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const managedTournaments = await directorService.getMyTournaments();
      setTournaments(managedTournaments);

      const results = await Promise.allSettled(
        managedTournaments.map(async (tournament) => {
          const matches: TournamentMatch[] = [];
          let page = 1;
          let pages = 1;

          while (page <= pages) {
            const response = await tournamentMatchService.getMatches(
              tournament._id,
              { page, limit: 100 }
            );
            const pageMatches = response.data.data;

            if (!Array.isArray(pageMatches)) {
              throw new Error("The fixtures response was invalid.");
            }

            matches.push(...pageMatches);
            pages = Math.max(1, Number(response.data.pages) || page);
            page += 1;
          }

          return matches.map((match) => ({
            match,
            tournamentId: tournament._id,
            tournamentName: tournament.name,
          }));
        })
      );

      const loadedFixtures: FixtureRow[] = [];
      const errors: string[] = [];

      results.forEach((result, index) => {
        if (result.status === "fulfilled") {
          loadedFixtures.push(...result.value);
        } else {
          errors.push(
            `${managedTournaments[index].name}: ${getErrorMessage(result.reason)}`
          );
        }
      });

      setFixtures(loadedFixtures);
      setError(errors.join(" "));
    } catch (loadError) {
      console.error("Failed to load director fixtures:", loadError);
      setTournaments([]);
      setFixtures([]);
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFixtures();
  }, [loadFixtures, refreshKey]);

  const sortedFixtures = useMemo(
    () =>
      [...fixtures].sort((a, b) => {
        const aTime = a.match.scheduledAt
          ? new Date(a.match.scheduledAt).getTime()
          : Number.POSITIVE_INFINITY;
        const bTime = b.match.scheduledAt
          ? new Date(b.match.scheduledAt).getTime()
          : Number.POSITIVE_INFINITY;

        return aTime - bTime || a.match.matchNumber - b.match.matchNumber;
      }),
    [fixtures]
  );

  const visibleFixtures = useMemo(() => {
    const query = search.trim().toLowerCase();

    return sortedFixtures.filter(({ match, tournamentId, tournamentName }) => {
      const matchesStatus =
        statusFilter === "all" || match.status === statusFilter;
      const matchesTournament =
        tournamentFilter === "all" || tournamentId === tournamentFilter;
      const matchesSearch =
        !query ||
        [
          tournamentName,
          getTeamName(match.homeTeam),
          getTeamName(match.awayTeam),
          match.venue || "",
          formatRound(match.round),
          `match ${match.matchNumber}`,
        ].some((value) => value.toLowerCase().includes(query));

      return matchesStatus && matchesTournament && matchesSearch;
    });
  }, [search, sortedFixtures, statusFilter, tournamentFilter]);

  const stats = useMemo(
    () => ({
      total: fixtures.length,
      upcoming: fixtures.filter((fixture) =>
        ["pending", "scheduled", "postponed"].includes(fixture.match.status)
      ).length,
      live: fixtures.filter((fixture) => fixture.match.status === "live")
        .length,
      completed: fixtures.filter(
        (fixture) =>
          ["completed", "walkover"].includes(fixture.match.status)
      ).length,
    }),
    [fixtures]
  );

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-blue-400">
            <Trophy size={16} />
            Tournament Management
          </p>
          <h1 className="mt-2 text-3xl font-bold text-white">Fixtures</h1>
          <p className="mt-2 text-sm text-slate-400">
            View scheduled matches across your assigned tournaments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRefreshKey((key) => key + 1)}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-white disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh fixtures
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Total fixtures", stats.total, "text-white"],
          ["Upcoming", stats.upcoming, "text-blue-300"],
          ["Live", stats.live, "text-red-300"],
          ["Completed", stats.completed, "text-emerald-300"],
        ].map(([label, value, color]) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5"
          >
            <p className="text-sm text-slate-400">{label}</p>
            <p className={`mt-2 text-2xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 md:grid-cols-[1fr_220px_220px]">
        <label className="relative">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search teams, tournament, venue..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
          />
        </label>
        <select
          value={tournamentFilter}
          onChange={(event) => setTournamentFilter(event.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
        >
          <option value="all">All tournaments</option>
          {tournaments.map((tournament) => (
            <option key={tournament._id} value={tournament._id}>
              {tournament.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm capitalize text-white outline-none focus:border-blue-500"
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </section>

      {loading ? (
        <div className="flex min-h-56 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-sm text-slate-400">
          <RefreshCw className="mr-2 animate-spin" size={18} />
          Loading fixtures...
        </div>
      ) : tournaments.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center">
          <Trophy className="mx-auto text-slate-500" size={32} />
          <h2 className="mt-3 font-semibold text-white">
            No tournaments assigned
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Fixtures will appear here when you have an active tournament
            appointment.
          </p>
        </div>
      ) : visibleFixtures.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center">
          <CalendarDays className="mx-auto text-slate-500" size={32} />
          <h2 className="mt-3 font-semibold text-white">
            {fixtures.length === 0
              ? "No fixtures scheduled yet"
              : "No fixtures found"}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {fixtures.length === 0
              ? "Create or schedule matches from one of your tournaments."
              : "There are no matches for the selected filters."}
          </p>
          {fixtures.length === 0 && (
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {tournaments.map((tournament) => (
                <Link
                  key={tournament._id}
                  to={`/director/tournaments/${tournament._id}/matches`}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
                >
                  {tournament.name}
                  <ArrowUpRight size={15} />
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : (
        <section className="space-y-3">
          {visibleFixtures.map(({ match, tournamentId, tournamentName }) => {
            const status = match.status.toLowerCase();
            const showScore = ["live", "completed", "walkover"].includes(status);

            return (
              <article
                key={`${tournamentId}-${match._id}`}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/director/tournaments/${tournamentId}`}
                        className="truncate text-sm font-semibold text-blue-300 hover:text-blue-200"
                      >
                        {tournamentName}
                      </Link>
                      <span className="text-slate-600">/</span>
                      <span className="text-sm text-slate-400">
                        Match {match.matchNumber} · {formatRound(match.round)}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${
                          STATUS_STYLES[status] ||
                          STATUS_STYLES.pending
                        }`}
                      >
                        {status.replaceAll("_", " ")}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                      <span className="font-semibold text-white">
                        {getTeamName(match.homeTeam)}
                      </span>
                      <span className="text-slate-500">
                        {showScore
                          ? `${match.homeScore ?? 0} – ${match.awayScore ?? 0}`
                          : "vs"}
                      </span>
                      <span className="font-semibold text-white">
                        {getTeamName(match.awayTeam)}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={14} />
                        {formatDate(match.scheduledAt)}
                      </span>
                      {match.venue && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={14} />
                          {match.venue}
                        </span>
                      )}
                      {match.durationMinutes && (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 size={14} />
                          {match.durationMinutes} min
                        </span>
                      )}
                    </div>
                  </div>

                  <Link
                    to={`/director/tournaments/${tournamentId}/matches`}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-300 transition hover:border-blue-500 hover:text-white"
                  >
                    Manage fixtures
                    <ArrowUpRight size={15} />
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
