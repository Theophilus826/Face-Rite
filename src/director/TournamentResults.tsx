import { useCallback, useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  MapPin,
  RefreshCw,
  Search,
  Shield,
  Trophy,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { directorService } from "../services/directorService";
import {
  tournamentMatchService,
  type TournamentMatch,
} from "../services/tournamentMatchService";

interface TournamentInfo {
  name?: string;
  status?: string;
}

interface ResultsData {
  tournament: TournamentInfo;
  matches: TournamentMatch[];
}

const MATCH_STATUSES = [
  "pending",
  "scheduled",
  "live",
  "completed",
  "walkover",
  "postponed",
  "cancelled",
];

const STATUS_STYLES: Record<string, string> = {
  pending: "border-slate-600 bg-slate-700/40 text-slate-300",
  scheduled: "border-blue-500/20 bg-blue-500/10 text-blue-300",
  live: "border-red-500/20 bg-red-500/10 text-red-300",
  completed: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
  walkover: "border-purple-500/20 bg-purple-500/10 text-purple-300",
  postponed: "border-amber-500/20 bg-amber-500/10 text-amber-300",
  cancelled: "border-rose-500/20 bg-rose-500/10 text-rose-300",
};

function getErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const data = error.response?.data;
    if (
      data &&
      typeof data === "object" &&
      "message" in data &&
      typeof data.message === "string"
    ) {
      return data.message;
    }
  }

  return error instanceof Error
    ? error.message
    : "Unable to load tournament results.";
}

function getTeamName(team: TournamentMatch["homeTeam"]): string {
  if (!team) return "To be decided";
  if (typeof team === "string") return team;
  return team.teamName || "To be decided";
}

function getRefereeName(referee: TournamentMatch["referee"]): string {
  if (!referee) return "";
  if (typeof referee === "string") return referee;
  return referee.name || "";
}

function formatRound(round: string): string {
  return round.replaceAll("_", " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase(),
  );
}

function formatDate(value?: string | null): string {
  if (!value) return "Date not set";

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date not set"
    : date.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });
}

async function getAllMatches(tournamentId: string): Promise<TournamentMatch[]> {
  const matches: TournamentMatch[] = [];
  let page = 1;
  let pages = 1;

  while (page <= pages) {
    const response = await tournamentMatchService.getMatches(tournamentId, {
      page,
      limit: 100,
    });
    const pageMatches = response.data.data;

    if (!Array.isArray(pageMatches)) {
      throw new Error("The tournament results response was invalid.");
    }

    matches.push(...pageMatches);
    pages = Math.max(1, Number(response.data.pages) || page);
    page += 1;
  }

  return matches;
}

function ResultCard({ match }: { match: TournamentMatch }) {
  const status = match.status.toLowerCase();
  const hasScore = ["live", "completed", "walkover"].includes(status);
  const homeYellow = match.homeYellowCards ?? 0;
  const awayYellow = match.awayYellowCards ?? 0;
  const homeRed = match.homeRedCards ?? 0;
  const awayRed = match.awayRedCards ?? 0;
  const refereeName = getRefereeName(match.referee);

  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-white">
            Match {match.matchNumber}
          </span>
          <span className="text-slate-600">/</span>
          <span className="text-sm text-slate-400">
            {formatRound(match.round)}
          </span>
          <span
            className={`rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${
              STATUS_STYLES[status] || STATUS_STYLES.pending
            }`}
          >
            {status.replaceAll("_", " ")}
          </span>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays size={14} />
            {formatDate(match.completedAt || match.scheduledAt)}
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

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-5">
        <div className="min-w-0 text-right">
          <p className="truncate text-base font-semibold text-white sm:text-lg">
            {getTeamName(match.homeTeam)}
          </p>
          <p className="mt-1 text-xs uppercase tracking-wide text-slate-500">
            Home
          </p>
        </div>
        <div className="min-w-[82px] text-center">
          <p className="text-2xl font-black tabular-nums text-white sm:text-3xl">
            {status === "walkover"
              ? "W/O"
              : hasScore
                ? `${match.homeScore ?? 0} - ${match.awayScore ?? 0}`
                : "vs"}
          </p>
          {match.penalties?.homeScore != null &&
            match.penalties.awayScore != null && (
              <p className="mt-1 text-xs text-slate-400">
                Pens {match.penalties.homeScore} - {match.penalties.awayScore}
              </p>
            )}
        </div>
        <div className="min-w-0 text-left">
          <p className="truncate text-base font-semibold text-white sm:text-lg">
            {getTeamName(match.awayTeam)}
          </p>
          <p className="mt-1 text-xs uppercase tracking-wide text-slate-500">
            Away
          </p>
        </div>
      </div>

      {(homeYellow || awayYellow || homeRed || awayRed || refereeName) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3 text-xs text-slate-400">
          <div className="flex flex-wrap gap-4">
            {(homeYellow > 0 || awayYellow > 0) && (
              <span>
                <span className="mr-1 inline-block h-3 w-2 rounded-sm bg-amber-400 align-[-2px]" />
                Yellow cards: {homeYellow} - {awayYellow}
              </span>
            )}
            {(homeRed > 0 || awayRed > 0) && (
              <span>
                <span className="mr-1 inline-block h-3 w-2 rounded-sm bg-red-500 align-[-2px]" />
                Red cards: {homeRed} - {awayRed}
              </span>
            )}
          </div>
          {refereeName && (
            <span className="inline-flex items-center gap-1.5">
              <Shield size={14} />
              {refereeName}
            </span>
          )}
        </div>
      )}

      {match.matchReport && (
        <details className="mt-3 border-t border-slate-800 pt-3">
          <summary className="cursor-pointer text-xs font-semibold text-blue-300 hover:text-blue-200">
            View match report
          </summary>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-400">
            {match.matchReport}
          </p>
        </details>
      )}
    </article>
  );
}

export default function TournamentResults() {
  const { id } = useParams<{ id: string }>();
  const [results, setResults] = useState<ResultsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const loadResults = useCallback(async () => {
    if (!id) {
      setError("Tournament ID is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [tournament, matches] = await Promise.all([
        directorService.getTournament(id) as Promise<TournamentInfo>,
        getAllMatches(id),
      ]);
      setResults({ tournament, matches });
    } catch (loadError) {
      console.error("Failed to load tournament results:", loadError);
      setResults(null);
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadResults();
  }, [loadResults, refreshKey]);

  const matches = results?.matches ?? [];
  const completed = matches.filter((match) =>
    ["completed", "walkover"].includes(match.status.toLowerCase()),
  );
  const goals = matches
    .filter((match) => match.status.toLowerCase() === "completed")
    .reduce(
      (total, match) =>
        total +
        (typeof match.homeScore === "number" ? match.homeScore : 0) +
        (typeof match.awayScore === "number" ? match.awayScore : 0),
      0,
    );
  const live = matches.filter(
    (match) => match.status.toLowerCase() === "live",
  ).length;

  const filteredMatches = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...matches]
      .filter((match) => {
        const status = match.status.toLowerCase();
        const matchesStatus = statusFilter === "all" || status === statusFilter;
        const matchesSearch =
          !query ||
          [
            getTeamName(match.homeTeam),
            getTeamName(match.awayTeam),
            formatRound(match.round),
            `match ${match.matchNumber}`,
            match.venue || "",
          ].some((value) => value.toLowerCase().includes(query));

        return matchesStatus && matchesSearch;
      })
      .sort((a, b) => {
        const aDate = new Date(a.completedAt || a.scheduledAt || 0).getTime();
        const bDate = new Date(b.completedAt || b.scheduledAt || 0).getTime();
        const aComplete = ["completed", "walkover"].includes(
          a.status.toLowerCase(),
        );
        const bComplete = ["completed", "walkover"].includes(
          b.status.toLowerCase(),
        );
        return (
          Number(bComplete) - Number(aComplete) ||
          bDate - aDate ||
          b.matchNumber - a.matchNumber
        );
      });
  }, [matches, search, statusFilter]);

  const tournamentName = results?.tournament.name || "Tournament results";

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-blue-400">
            <Trophy size={16} />
            Tournament Management
          </p>
          <h1 className="mt-2 text-3xl font-bold text-white">Results</h1>
          <p className="mt-2 text-sm text-slate-400">{tournamentName}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {id && (
            <Link
              to={`/director/tournaments/${id}`}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-white"
            >
              <ArrowLeft size={16} />
              Tournament overview
            </Link>
          )}
          <button
            type="button"
            onClick={() => setRefreshKey((current) => current + 1)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-white disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh results
          </button>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-56 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-sm text-slate-400">
          <RefreshCw className="mr-2 animate-spin" size={18} />
          Loading results...
        </div>
      ) : results ? (
        <>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ["Matches", matches.length, "text-white"],
              ["Completed", completed.length, "text-emerald-300"],
              ["Goals", goals, "text-amber-300"],
              ["Live", live, "text-red-300"],
            ].map(([label, value, color]) => (
              <article
                key={label}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5"
              >
                <p className="text-sm text-slate-400">{label}</p>
                <p className={`mt-2 text-2xl font-bold ${color}`}>{value}</p>
              </article>
            ))}
          </section>

          <section className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 md:grid-cols-[1fr_220px]">
            <label className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search teams, venue, round or match number..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
              />
            </label>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm capitalize text-white outline-none focus:border-blue-500"
              aria-label="Filter match status"
            >
              <option value="all">All statuses</option>
              {MATCH_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </section>

          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Match results</h2>
              <p className="mt-1 text-sm text-slate-400">
                {filteredMatches.length} match(es) shown
              </p>
            </div>
            <Link
              to={`/director/tournaments/${id}/matches`}
              className="text-sm font-semibold text-blue-300 hover:text-blue-200"
            >
              Manage matches
            </Link>
          </div>

          {filteredMatches.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center">
              <Trophy className="mx-auto text-slate-500" size={32} />
              <h2 className="mt-3 font-semibold text-white">No results found</h2>
              <p className="mt-1 text-sm text-slate-400">
                No matches match the selected status or search.
              </p>
            </div>
          ) : (
            <section className="space-y-3">
              {filteredMatches.map((match) => (
                <ResultCard key={match._id} match={match} />
              ))}
            </section>
          )}
        </>
      ) : null}
    </div>
  );
}
