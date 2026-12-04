import { useCallback, useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ShieldCheck,
  Target,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { directorService } from "../services/directorService";
import {
  tournamentMatchService,
  type TournamentMatch,
} from "../services/tournamentMatchService";
import {
  tournamentTeamService,
  type TournamentTeam,
} from "../services/tournamentTeamService";

interface TournamentInfo {
  name?: string;
  status?: string;
  startDate?: string | null;
  endDate?: string | null;
  location?: string | {
    city?: string;
    state?: string;
    country?: string;
    venue?: string;
  };
}

interface ReportData {
  tournament: TournamentInfo;
  teams: TournamentTeam[];
  matches: TournamentMatch[];
}

interface TeamStanding {
  id: string;
  name: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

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
    : "Unable to load this tournament report.";
}

function getTeamId(team: unknown): string {
  if (typeof team === "string") return team;
  if (!team || typeof team !== "object") return "";

  const record = team as Record<string, unknown>;
  return String(record._id || record.id || "");
}

function getTeamName(team: unknown): string {
  if (!team) return "To be decided";
  if (typeof team === "string") return team;
  if (typeof team !== "object") return "To be decided";

  const record = team as Record<string, unknown>;
  return String(record.teamName || record.name || "To be decided");
}

function getRegistrationStatus(team: TournamentTeam): string {
  return String(team.status || team.approvalStatus || "pending").toLowerCase();
}

function getLocation(value: TournamentInfo["location"]): string {
  if (typeof value === "string") return value;
  if (!value) return "Location not specified";

  return [value.venue, value.city, value.state, value.country]
    .filter(Boolean)
    .join(", ") || "Location not specified";
}

function formatDate(value?: string | null): string {
  if (!value) return "Not scheduled";

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not scheduled"
    : date.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

async function getAllTeams(tournamentId: string): Promise<TournamentTeam[]> {
  const teams: TournamentTeam[] = [];
  let page = 1;
  let pages = 1;

  while (page <= pages) {
    const response = await tournamentTeamService.getTournamentTeamsPage(
      tournamentId,
      { page, limit: 50 },
    );
    teams.push(...response.teams);
    pages = Math.max(1, Number(response.pagination.pages) || page);
    page += 1;
  }

  return teams;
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
      throw new Error("The tournament matches response was invalid.");
    }

    matches.push(...pageMatches);
    pages = Math.max(1, Number(response.data.pages) || page);
    page += 1;
  }

  return matches;
}

function buildStandings(teams: TournamentTeam[], matches: TournamentMatch[]) {
  const approvedTeams = teams.filter(
    (team) => getRegistrationStatus(team) === "approved",
  );
  const standings = new Map<string, TeamStanding>();

  approvedTeams.forEach((team) => {
    const id = String(team._id || team.id || team.teamId || "");
    if (!id) return;

    standings.set(id, {
      id,
      name: team.teamName || team.name || "Unnamed team",
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
    });
  });

  matches.forEach((match) => {
    if (match.isBye) return;

    const status = match.status.toLowerCase();
    const home = standings.get(getTeamId(match.homeTeam));
    const away = standings.get(getTeamId(match.awayTeam));
    if (!home || !away) return;

    if (status === "walkover") {
      const winnerId = getTeamId(match.winner);
      if (winnerId === home.id) {
        home.played += 1;
        home.wins += 1;
        home.points += 3;
        away.played += 1;
        away.losses += 1;
      } else if (winnerId === away.id) {
        away.played += 1;
        away.wins += 1;
        away.points += 3;
        home.played += 1;
        home.losses += 1;
      }
      return;
    }

    if (
      status !== "completed" ||
      typeof match.homeScore !== "number" ||
      typeof match.awayScore !== "number"
    ) {
      return;
    }

    home.played += 1;
    away.played += 1;
    home.goalsFor += match.homeScore;
    home.goalsAgainst += match.awayScore;
    away.goalsFor += match.awayScore;
    away.goalsAgainst += match.homeScore;

    if (match.homeScore > match.awayScore) {
      home.wins += 1;
      home.points += 3;
      away.losses += 1;
    } else if (match.homeScore < match.awayScore) {
      away.wins += 1;
      away.points += 3;
      home.losses += 1;
    } else {
      home.draws += 1;
      away.draws += 1;
      home.points += 1;
      away.points += 1;
    }
  });

  return [...standings.values()].sort(
    (a, b) =>
      b.points - a.points ||
      (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) ||
      b.goalsFor - a.goalsFor ||
      a.name.localeCompare(b.name),
  );
}

function ReportStat({
  label,
  value,
  detail,
  icon: Icon,
  color,
}: {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  color: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-400">{label}</p>
          <p className="mt-3 text-3xl font-bold text-white">{value}</p>
          <p className="mt-2 text-xs text-slate-500">{detail}</p>
        </div>
        <span className={`rounded-xl p-3 ${color}`}>
          <Icon size={20} />
        </span>
      </div>
    </article>
  );
}

export default function TournamentReport() {
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const loadReport = useCallback(async () => {
    if (!id) {
      setError("Tournament ID is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [tournament, teams, matches] = await Promise.all([
        directorService.getTournament(id) as Promise<TournamentInfo>,
        getAllTeams(id),
        getAllMatches(id),
      ]);

      setReport({ tournament, teams, matches });
    } catch (loadError) {
      console.error("Failed to load tournament report:", loadError);
      setReport(null);
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadReport();
  }, [loadReport, refreshKey]);

  const teams = report?.teams ?? [];
  const matches = report?.matches ?? [];
  const approvedCount = teams.filter(
    (team) => getRegistrationStatus(team) === "approved",
  ).length;
  const pendingCount = teams.filter(
    (team) => getRegistrationStatus(team) === "pending",
  ).length;
  const rejectedCount = teams.filter(
    (team) => ["rejected", "withdrawn"].includes(getRegistrationStatus(team)),
  ).length;
  const completedMatches = matches.filter((match) =>
    ["completed", "walkover"].includes(match.status.toLowerCase()),
  );
  const upcomingMatches = matches.filter((match) =>
    ["pending", "scheduled", "postponed"].includes(match.status.toLowerCase()),
  ).length;
  const liveMatches = matches.filter(
    (match) => match.status.toLowerCase() === "live",
  ).length;
  const totalGoals = matches
    .filter((match) => match.status.toLowerCase() === "completed")
    .reduce(
      (total, match) =>
        total +
        (typeof match.homeScore === "number" ? match.homeScore : 0) +
        (typeof match.awayScore === "number" ? match.awayScore : 0),
      0,
    );

  const standings = useMemo(
    () => buildStandings(teams, matches),
    [teams, matches],
  );
  const recentResults = useMemo(
    () =>
      [...completedMatches]
        .sort((a, b) => {
          const aDate = a.scheduledAt
            ? new Date(a.scheduledAt).getTime()
            : 0;
          const bDate = b.scheduledAt
            ? new Date(b.scheduledAt).getTime()
            : 0;
          return bDate - aDate || b.matchNumber - a.matchNumber;
        })
        .slice(0, 6),
    [completedMatches],
  );

  const tournamentName = report?.tournament.name || "Tournament report";
  const tournamentStatus = report?.tournament.status || "Status unavailable";
  const tournamentLocation = getLocation(report?.tournament.location);

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-blue-400">
            <Trophy size={16} />
            Tournament Management
          </p>
          <h1 className="mt-2 text-3xl font-bold text-white">
            Tournament Report
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            {tournamentName} · {tournamentStatus.replace(/_/g, " ")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {id && (
            <>
              <Link
                to={`/director/tournaments/${id}/teams`}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-white"
              >
                Teams
                <ArrowUpRight size={15} />
              </Link>
              <Link
                to={`/director/tournaments/${id}/matches`}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-white"
              >
                Matches
                <ArrowUpRight size={15} />
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setRefreshKey((current) => current + 1)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-white disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh report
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
          Building tournament report...
        </div>
      ) : report ? (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <ReportStat
              label="Registered teams"
              value={teams.length.toLocaleString()}
              detail={`${approvedCount} approved · ${pendingCount} pending`}
              icon={Users}
              color="bg-blue-500/10 text-blue-300"
            />
            <ReportStat
              label="Matches played"
              value={completedMatches.length.toLocaleString()}
              detail={`${matches.length} total fixtures`}
              icon={CheckCircle2}
              color="bg-emerald-500/10 text-emerald-300"
            />
            <ReportStat
              label="Goals scored"
              value={totalGoals.toLocaleString()}
              detail="Across completed matches"
              icon={Target}
              color="bg-amber-500/10 text-amber-300"
            />
            <ReportStat
              label="Fixtures remaining"
              value={upcomingMatches.toLocaleString()}
              detail={`${liveMatches} currently live`}
              icon={Activity}
              color="bg-violet-500/10 text-violet-300"
            />
          </section>

          <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center gap-3">
                <CalendarDays className="text-blue-300" size={20} />
                <h2 className="font-bold text-white">Tournament overview</h2>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Tournament dates</p>
                  <p className="mt-2 text-sm font-semibold text-slate-200">
                    {formatDate(report.tournament.startDate)}
                    {" — "}
                    {formatDate(report.tournament.endDate)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Location</p>
                  <p className="mt-2 text-sm font-semibold text-slate-200">
                    {tournamentLocation}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Registration review</p>
                  <p className="mt-2 text-sm font-semibold text-slate-200">
                    {approvedCount} approved · {pendingCount} awaiting review ·{" "}
                    {rejectedCount} rejected/withdrawn
                  </p>
                </div>
                <div className="rounded-xl bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Match status</p>
                  <p className="mt-2 text-sm font-semibold text-slate-200">
                    {completedMatches.length} completed · {liveMatches} live ·{" "}
                    {upcomingMatches} upcoming
                  </p>
                </div>
              </div>
            </article>

            <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center gap-3">
                <ShieldCheck className="text-emerald-300" size={20} />
                <h2 className="font-bold text-white">Team registration</h2>
              </div>
              <div className="mt-5 space-y-4">
                {[
                  ["Approved", approvedCount, "bg-emerald-400"],
                  ["Pending", pendingCount, "bg-amber-400"],
                  ["Rejected / withdrawn", rejectedCount, "bg-rose-400"],
                ].map(([label, count, color]) => (
                  <div key={label}>
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span className="text-slate-400">{label}</span>
                      <span className="font-semibold text-white">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${color}`}
                        style={{
                          width: teams.length
                            ? `${(Number(count) / teams.length) * 100}%`
                            : "0%",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs text-slate-500">
                {teams.length} total team registrations
              </p>
            </article>
          </section>

          <section className="grid gap-5 xl:grid-cols-2">
            <article className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-800 p-5">
                <div>
                  <h2 className="font-bold text-white">Team performance</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Calculated from completed results: 3 points for a win, 1 for a draw
                  </p>
                </div>
                <Trophy className="text-amber-300" size={20} />
              </div>
              {standings.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-400">
                  Approved teams and completed match results will appear here.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-slate-950/70 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Team</th>
                        <th className="px-3 py-3">P</th>
                        <th className="px-3 py-3">W</th>
                        <th className="px-3 py-3">D</th>
                        <th className="px-3 py-3">L</th>
                        <th className="px-3 py-3">GF</th>
                        <th className="px-3 py-3">GA</th>
                        <th className="px-3 py-3">GD</th>
                        <th className="px-4 py-3 text-right">Pts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {standings.map((standing, index) => (
                        <tr key={standing.id} className="text-slate-300">
                          <td className="px-4 py-3">
                            <span className="mr-2 text-slate-500">
                              {index + 1}
                            </span>
                            <span className="font-semibold text-white">
                              {standing.name}
                            </span>
                          </td>
                          <td className="px-3 py-3">{standing.played}</td>
                          <td className="px-3 py-3">{standing.wins}</td>
                          <td className="px-3 py-3">{standing.draws}</td>
                          <td className="px-3 py-3">{standing.losses}</td>
                          <td className="px-3 py-3">{standing.goalsFor}</td>
                          <td className="px-3 py-3">{standing.goalsAgainst}</td>
                          <td className="px-3 py-3">
                            {standing.goalsFor - standing.goalsAgainst}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-white">
                            {standing.points}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>

            <article className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-800 p-5">
                <div>
                  <h2 className="font-bold text-white">Recent results</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Latest completed fixtures
                  </p>
                </div>
                <Clock3 className="text-blue-300" size={20} />
              </div>
              {recentResults.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-400">
                  Completed match results will appear here.
                </p>
              ) : (
                <div className="divide-y divide-slate-800">
                  {recentResults.map((match) => (
                    <div
                      key={match._id}
                      className="flex items-center justify-between gap-4 p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">
                          {getTeamName(match.homeTeam)}
                        </p>
                        <p className="my-1 text-xs text-slate-500">
                          Match {match.matchNumber} ·{" "}
                          {match.round.replaceAll("_", " ")}
                        </p>
                        <p className="truncate text-sm font-semibold text-white">
                          {getTeamName(match.awayTeam)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-bold text-white">
                          {match.status.toLowerCase() === "walkover"
                            ? "W/O"
                            : `${match.homeScore ?? 0} - ${match.awayScore ?? 0}`}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatDate(match.scheduledAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </section>
        </>
      ) : null}
    </div>
  );
}
