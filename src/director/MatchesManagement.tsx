
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";

import tournamentMatchService, {
  type MatchRound,
  type CreateMatchData,
  type UpdateMatchData,
  type SubmitResultData,
} from "../services/tournamentMatchService";

import { tournamentTeamService } from "../services/tournamentTeamService";
import type { TournamentTeam } from "../services/tournamentTeamService";

type MatchStatus =
  | "pending"
  | "scheduled"
  | "live"
  | "completed"
  | "postponed"
  | "cancelled"
  | "walkover";

interface TeamInfo {
  _id?: string;
  id?: string;
  teamName?: string;
  teamLogo?: string;
}

interface PersonInfo {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
}

interface Match {
  _id: string;
  matchNumber: number;
  round: MatchRound;
  homeTeam?: TeamInfo | string | null;
  awayTeam?: TeamInfo | string | null;
  winner?: TeamInfo | string | null;
  referee?: PersonInfo | string | null;
  venue?: string;
  scheduledAt?: string;
  durationMinutes?: number;
  status: MatchStatus;
  isBye?: boolean;
  homeScore?: number;
  awayScore?: number;
  penalties?: {
    homeScore: number;
    awayScore: number;
  };
  homeYellowCards?: number;
  awayYellowCards?: number;
  homeRedCards?: number;
  awayRedCards?: number;
  matchReport?: string;
  adminNotes?: string;
  resultApprovedAt?: string;
  createdAt?: string;
}

interface MatchesResponse {
  success: boolean;
  count: number;
  total: number;
  page: number;
  pages: number;
  data: Match[];
}

type ModalType =
  | "create"
  | "edit"
  | "result"
  | "referee"
  | "postpone"
  | "cancel"
  | null;

const ROUND_OPTIONS: { value: MatchRound; label: string }[] = [
  { value: "preliminary", label: "Preliminary" },
  { value: "round_of_16", label: "Round of 16" },
  { value: "quarter_final", label: "Quarter Final" },
  { value: "semi_final", label: "Semi Final" },
  { value: "third_place", label: "Third Place" },
  { value: "final", label: "Final" },
];

const STATUS_OPTIONS: MatchStatus[] = [
  "pending",
  "scheduled",
  "live",
  "completed",
  "postponed",
  "cancelled",
  "walkover",
];

const statusStyles: Record<string, string> = {
  pending: "bg-slate-700/60 text-slate-300",
  scheduled: "bg-blue-500/15 text-blue-400",
  live: "bg-red-500/15 text-red-400",
  completed: "bg-emerald-500/15 text-emerald-400",
  postponed: "bg-amber-500/15 text-amber-400",
  cancelled: "bg-rose-500/15 text-rose-400",
  walkover: "bg-purple-500/15 text-purple-400",
};

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

const getObjectName = (
  value?: TeamInfo | PersonInfo | string | null,
  fallback = "Not assigned"
) => {
  if (!value) return fallback;
  if (typeof value === "string") return value;

  return (
    ("teamName" in value ? value.teamName : undefined) ||
    ("name" in value ? value.name : undefined) ||
    value._id ||
    fallback
  );
};

const getObjectId = (
  value?: TeamInfo | PersonInfo | string | null
): string => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value._id || value.id || "";
};

const getTeamId = (team: TournamentTeam) =>
  String(team._id ?? team.id ?? team.teamId ?? "");

const getTeamName = (team: TournamentTeam) => {
  const nestedTeam =
    team.team && typeof team.team === "object" ? team.team : null;

  const candidates = [
    team.teamName,
    team.name,
    nestedTeam?.teamName,
    nestedTeam?.name,
  ];

  const name = candidates.find(
    (value) => typeof value === "string" && value.trim().length > 0
  );

  return name ? String(name).trim() : "Unnamed team";
};

const getTeamStatus = (team: TournamentTeam) =>
  String(team.approvalStatus ?? team.status ?? "pending").toLowerCase();

const isApprovedTeam = (team: TournamentTeam) =>
  ["approved", "accepted"].includes(getTeamStatus(team));

const formatRound = (round?: string) =>
  ROUND_OPTIONS.find((item) => item.value === round)?.label ||
  round?.replaceAll("_", " ") ||
  "Unknown";

const formatDate = (date?: string) => {
  if (!date) return "Not scheduled";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Invalid date";

  return parsed.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const toDateTimeInput = (date?: string) => {
  if (!date) return "";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";

  const localDate = new Date(
    parsed.getTime() - parsed.getTimezoneOffset() * 60000
  );

  return localDate.toISOString().slice(0, 16);
};

const MatchesManagement = () => {
  const { id: tournamentId } = useParams<{ id: string }>();

  // Match data
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Approved tournament teams
  const [teams, setTeams] = useState<TournamentTeam[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [teamError, setTeamError] = useState("");

  // Filters and pagination
  const [roundFilter, setRoundFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  // Modal
  const [modal, setModal] = useState<ModalType>(null);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);

  // Create/edit form
  const [matchNumber, setMatchNumber] = useState("");
  const [round, setRound] = useState<MatchRound>("preliminary");
  const [homeTeam, setHomeTeam] = useState("");
  const [awayTeam, setAwayTeam] = useState("");
  const [venue, setVenue] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("10");
  const [isBye, setIsBye] = useState(false);

  // Result form
  const [homeScore, setHomeScore] = useState("0");
  const [awayScore, setAwayScore] = useState("0");
  const [penaltyHome, setPenaltyHome] = useState("");
  const [penaltyAway, setPenaltyAway] = useState("");
  const [homeYellowCards, setHomeYellowCards] = useState("0");
  const [awayYellowCards, setAwayYellowCards] = useState("0");
  const [homeRedCards, setHomeRedCards] = useState("0");
  const [awayRedCards, setAwayRedCards] = useState("0");
  const [matchReport, setMatchReport] = useState("");

  // Other action forms
  const [refereeId, setRefereeId] = useState("");
  const [postponeDate, setPostponeDate] = useState("");
  const [adminNotes, setAdminNotes] = useState("");

  // Load approved teams for this tournament
  const loadTeams = useCallback(async () => {
    if (!tournamentId) return;

    try {
      setLoadingTeams(true);
      setTeamError("");

      const response =
        await tournamentTeamService.getTournamentTeams(tournamentId);

      const approvedTeams = (response || []).filter(isApprovedTeam);
      setTeams(approvedTeams);
    } catch (err) {
      setTeamError(getErrorMessage(err));
      setTeams([]);
    } finally {
      setLoadingTeams(false);
    }
  }, [tournamentId]);

  // Load matches
  const loadMatches = useCallback(async () => {
    if (!tournamentId) {
      setError("Tournament ID is missing from the URL.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await tournamentMatchService.getMatches(
        tournamentId,
        {
          page,
          limit: 10,
          ...(roundFilter ? { round: roundFilter as MatchRound } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
        }
      );

      const result = response.data as MatchesResponse;

      setMatches(result.data || []);
      setTotal(result.total ?? result.count ?? 0);
      setPages(result.pages || 1);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [tournamentId, page, roundFilter, statusFilter]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  const clearMessages = () => {
    setError("");
    setSuccess("");
  };

  const closeModal = () => {
    setModal(null);
    setSelectedMatch(null);
    clearMessages();
  };

  const refreshMatches = async () => {
    await loadMatches();
  };

  const openCreateModal = () => {
    setSelectedMatch(null);
    setMatchNumber("");
    setRound("preliminary");
    setHomeTeam("");
    setAwayTeam("");
    setVenue("");
    setScheduledAt("");
    setDurationMinutes("10");
    setIsBye(false);
    clearMessages();
    setModal("create");

    if (teams.length === 0 && !loadingTeams) {
      loadTeams();
    }
  };

  const openEditModal = (match: Match) => {
    setSelectedMatch(match);
    setVenue(match.venue || "");
    setScheduledAt(toDateTimeInput(match.scheduledAt));
    setDurationMinutes(String(match.durationMinutes || 10));
    clearMessages();
    setModal("edit");
  };

  const openResultModal = (match: Match) => {
    setSelectedMatch(match);
    setHomeScore(String(match.homeScore ?? 0));
    setAwayScore(String(match.awayScore ?? 0));
    setPenaltyHome(String(match.penalties?.homeScore ?? ""));
    setPenaltyAway(String(match.penalties?.awayScore ?? ""));
    setHomeYellowCards(String(match.homeYellowCards ?? 0));
    setAwayYellowCards(String(match.awayYellowCards ?? 0));
    setHomeRedCards(String(match.homeRedCards ?? 0));
    setAwayRedCards(String(match.awayRedCards ?? 0));
    setMatchReport(match.matchReport || "");
    clearMessages();
    setModal("result");
  };

  const openRefereeModal = (match: Match) => {
    setSelectedMatch(match);
    setRefereeId(getObjectId(match.referee));
    clearMessages();
    setModal("referee");
  };

  const openPostponeModal = (match: Match) => {
    setSelectedMatch(match);
    setPostponeDate(toDateTimeInput(match.scheduledAt));
    setAdminNotes(match.adminNotes || "");
    clearMessages();
    setModal("postpone");
  };

  const openCancelModal = (match: Match) => {
    setSelectedMatch(match);
    setAdminNotes("");
    clearMessages();
    setModal("cancel");
  };

  // Create match
  const handleCreateMatch = async (event: FormEvent) => {
    event.preventDefault();
    if (!tournamentId) return;

    if (!matchNumber || Number(matchNumber) < 1) {
      setError("Enter a valid match number.");
      return;
    }

    if (isBye) {
      if (!homeTeam) {
        setError("Select a team for the bye match.");
        return;
      }
    } else {
      if (!homeTeam || !awayTeam) {
        setError("Select both home and away teams.");
        return;
      }

      if (homeTeam === awayTeam) {
        setError("Home and away teams must be different.");
        return;
      }
    }

    const payload: CreateMatchData = {
      matchNumber: Number(matchNumber),
      round,
      homeTeam,
      ...(isBye ? {} : { awayTeam }),
      venue,
      ...(scheduledAt
        ? { scheduledAt: new Date(scheduledAt).toISOString() }
        : {}),
      durationMinutes: Number(durationMinutes) || 10,
      isBye,
    };

    try {
      setSubmitting(true);
      clearMessages();

      await tournamentMatchService.createMatch(tournamentId, payload);

      setModal(null);
      setSuccess("Match created successfully.");

      if (page !== 1) {
        setPage(1);
      } else {
        await loadMatches();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Update schedule
  const handleEditMatch = async (event: FormEvent) => {
    event.preventDefault();
    if (!tournamentId || !selectedMatch) return;

    const payload: UpdateMatchData = {
      venue,
      ...(scheduledAt
        ? { scheduledAt: new Date(scheduledAt).toISOString() }
        : {}),
      durationMinutes: Number(durationMinutes) || 10,
    };

    try {
      setSubmitting(true);
      clearMessages();

      await tournamentMatchService.updateMatch(
        tournamentId,
        selectedMatch._id,
        payload
      );

      setModal(null);
      setSuccess("Match updated successfully.");
      await loadMatches();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Start match
  const handleStartMatch = async (match: Match) => {
    if (!tournamentId) return;
    if (!window.confirm(`Start Match ${match.matchNumber}?`)) return;

    try {
      clearMessages();
      await tournamentMatchService.startMatch(tournamentId, match._id);
      setSuccess("Match started successfully.");
      await loadMatches();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  // Submit result
  const handleSubmitResult = async (event: FormEvent) => {
    event.preventDefault();
    if (!tournamentId || !selectedMatch) return;

    const payload: SubmitResultData = {
      homeScore: Number(homeScore),
      awayScore: Number(awayScore),
      homeYellowCards: Number(homeYellowCards),
      awayYellowCards: Number(awayYellowCards),
      homeRedCards: Number(homeRedCards),
      awayRedCards: Number(awayRedCards),
      matchReport,
    };

    const hasPenalty =
      penaltyHome.trim() !== "" || penaltyAway.trim() !== "";

    if (hasPenalty) {
      if (penaltyHome.trim() === "" || penaltyAway.trim() === "") {
        setError("Enter both penalty scores.");
        return;
      }

      if (Number(penaltyHome) === Number(penaltyAway)) {
        setError("Penalty scores must be different.");
        return;
      }

      payload.penalties = {
        homeScore: Number(penaltyHome),
        awayScore: Number(penaltyAway),
      };
    }

    try {
      setSubmitting(true);
      clearMessages();

      await tournamentMatchService.submitResult(
        tournamentId,
        selectedMatch._id,
        payload
      );

      setModal(null);
      setSuccess("Result submitted and awaiting approval.");
      await loadMatches();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Approve result
  const handleApproveResult = async (match: Match) => {
    if (!tournamentId) return;

    if (!window.confirm(`Approve the result for Match ${match.matchNumber}?`))
      return;

    try {
      clearMessages();

      await tournamentMatchService.approveResult(
        tournamentId,
        match._id
      );

      setSuccess("Match result approved.");
      await loadMatches();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  // Assign referee
  const handleAssignReferee = async (event: FormEvent) => {
    event.preventDefault();
    if (!tournamentId || !selectedMatch) return;

    if (!refereeId.trim()) {
      setError("Enter the referee user ID.");
      return;
    }

    try {
      setSubmitting(true);
      clearMessages();

      await tournamentMatchService.assignReferee(
        tournamentId,
        selectedMatch._id,
        refereeId.trim()
      );

      setModal(null);
      setSuccess("Referee assigned successfully.");
      await loadMatches();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Postpone match
  const handlePostponeMatch = async (event: FormEvent) => {
    event.preventDefault();
    if (!tournamentId || !selectedMatch) return;

    try {
      setSubmitting(true);
      clearMessages();

      await tournamentMatchService.postponeMatch(
        tournamentId,
        selectedMatch._id,
        {
          ...(postponeDate
            ? { scheduledAt: new Date(postponeDate).toISOString() }
            : {}),
          adminNotes,
        }
      );

      setModal(null);
      setSuccess("Match postponed successfully.");
      await loadMatches();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Cancel match
  const handleCancelMatch = async (event: FormEvent) => {
    event.preventDefault();
    if (!tournamentId || !selectedMatch) return;

    try {
      setSubmitting(true);
      clearMessages();

      await tournamentMatchService.cancelMatch(
        tournamentId,
        selectedMatch._id,
        adminNotes
      );

      setModal(null);
      setSuccess("Match cancelled successfully.");
      await loadMatches();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Delete match
  const handleDeleteMatch = async (match: Match) => {
    if (!tournamentId) return;

    if (
      !window.confirm(
        `Delete Match ${match.matchNumber}? This cannot be undone.`
      )
    )
      return;

    try {
      clearMessages();

      await tournamentMatchService.deleteMatch(
        tournamentId,
        match._id
      );

      setSuccess("Match deleted successfully.");

      if (matches.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await loadMatches();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const isResultPending = (match: Match) =>
    match.status === "completed" && !match.resultApprovedAt;

  const canEdit = (match: Match) =>
    !["live", "completed", "walkover"].includes(match.status);

  const canDelete = (match: Match) =>
    !["live", "completed", "walkover"].includes(match.status);

  const canPostpone = (match: Match) =>
    !["completed", "walkover", "cancelled"].includes(match.status);

  const canCancel = (match: Match) =>
    !["completed", "walkover", "cancelled"].includes(match.status);

  if (!tournamentId) {
    return <div className="p-6 text-red-400">Tournament ID is missing.</div>;
  }

  return (
    <div className="min-h-screen bg-slate-950 p-4 text-white sm:p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              to={`/director/tournaments/${tournamentId}`}
              className="mb-2 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-blue-400"
            >
              ← Back to tournament
            </Link>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Match Management
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              Create fixtures, manage match schedules and record results.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            + Create Match
          </button>
        </div>

        {/* Notifications */}
        {error && (
          <div className="flex items-center justify-between rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <span>{error}</span>
            <button onClick={() => setError("")}>×</button>
          </div>
        )}

        {success && (
          <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            <span>{success}</span>
            <button onClick={() => setSuccess("")}>×</button>
          </div>
        )}

        {/* Summary */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SummaryCard label="Total Matches" value={total} />
          <SummaryCard label="On This Page" value={matches.length} />

          <SummaryCard
            label="Live Matches"
            value={matches.filter((match) => match.status === "live").length}
            valueClass="text-red-400"
          />

          <SummaryCard
            label="Awaiting Approval"
            value={matches.filter(isResultPending).length}
            valueClass="text-amber-400"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:flex-row">
          <div className="flex-1">
            <label className="mb-1 block text-xs text-slate-400">
              Filter by round
            </label>

            <select
              value={roundFilter}
              onChange={(event) => {
                setRoundFilter(event.target.value);
                setPage(1);
              }}
              className="form-input"
            >
              <option value="">All rounds</option>
              {ROUND_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1">
            <label className="mb-1 block text-xs text-slate-400">
              Filter by status
            </label>

            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              className="form-input"
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => {
                setRoundFilter("");
                setStatusFilter("");
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 sm:w-auto"
            >
              Clear filters
            </button>
          </div>
        </div>

        {/* Match list */}
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
            <div>
              <h2 className="font-semibold">Tournament Matches</h2>
              <p className="mt-1 text-xs text-slate-400">
                Manage all fixtures for this tournament
              </p>
            </div>

            <button
              onClick={refreshMatches}
              disabled={loading}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-400">
              Loading matches...
            </div>
          ) : matches.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-4xl">⚽</div>
              <h3 className="mt-3 font-semibold">No matches found</h3>
              <p className="mt-1 text-sm text-slate-400">
                Create a match or change your filters.
              </p>

              <button
                onClick={openCreateModal}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium hover:bg-blue-500"
              >
                Create first match
              </button>
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-800">
                {matches.map((match) => (
                  <div
                    key={match._id}
                    className="space-y-4 p-5 transition hover:bg-slate-800/30"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-300">
                          Match #{match.matchNumber}
                        </span>

                        <span className="text-sm text-slate-400">
                          {formatRound(match.round)}
                        </span>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                            statusStyles[match.status] ||
                            "bg-slate-700 text-slate-300"
                          }`}
                        >
                          {match.status}
                        </span>

                        {isResultPending(match) && (
                          <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs text-amber-400">
                            Awaiting approval
                          </span>
                        )}

                        {match.status === "completed" &&
                          match.resultApprovedAt && (
                            <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-400">
                              Approved
                            </span>
                          )}
                      </div>

                      <span className="text-xs text-slate-500">
                        {formatDate(match.scheduledAt)}
                      </span>
                    </div>

                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {getObjectName(match.homeTeam, "Home team")}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">Home</p>
                      </div>

                      <div className="text-center">
                        {match.status === "completed" ||
                        match.status === "live" ? (
                          <div className="text-xl font-bold tabular-nums">
                            {match.homeScore ?? 0} : {match.awayScore ?? 0}
                          </div>
                        ) : (
                          <div className="text-sm font-semibold text-slate-500">
                            VS
                          </div>
                        )}

                        {match.penalties && (
                          <p className="mt-1 text-xs text-slate-500">
                            Pens: {match.penalties.homeScore} -{" "}
                            {match.penalties.awayScore}
                          </p>
                        )}
                      </div>

                      <div className="min-w-0 text-right">
                        <p className="truncate font-semibold">
                          {getObjectName(match.awayTeam, "Away team")}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">Away</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
                      <span>Venue: {match.venue || "Not specified"}</span>
                      <span>Referee: {getObjectName(match.referee)}</span>
                      <span>
                        Duration: {match.durationMinutes || 10} minutes
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-3">
                      {isResultPending(match) && (
                        <ActionButton
                          onClick={() => handleApproveResult(match)}
                          color="emerald"
                        >
                          Approve Result
                        </ActionButton>
                      )}

                      {(match.status === "pending" ||
                        match.status === "scheduled") && (
                        <ActionButton
                          onClick={() => handleStartMatch(match)}
                          color="blue"
                          disabled={match.isBye}
                        >
                          Start Match
                        </ActionButton>
                      )}

                      {match.status === "live" && (
                        <ActionButton
                          onClick={() => openResultModal(match)}
                          color="emerald"
                        >
                          Submit Result
                        </ActionButton>
                      )}

                      {canEdit(match) && (
                        <>
                          <ActionButton
                            onClick={() => openEditModal(match)}
                          >
                            Edit Schedule
                          </ActionButton>

                          <ActionButton
                            onClick={() => openRefereeModal(match)}
                          >
                            Assign Referee
                          </ActionButton>
                        </>
                      )}

                      {canPostpone(match) && (
                        <ActionButton
                          onClick={() => openPostponeModal(match)}
                          color="amber"
                        >
                          Postpone
                        </ActionButton>
                      )}

                      {canCancel(match) && (
                        <ActionButton
                          onClick={() => openCancelModal(match)}
                          color="rose"
                        >
                          Cancel
                        </ActionButton>
                      )}

                      {canDelete(match) && (
                        <ActionButton
                          onClick={() => handleDeleteMatch(match)}
                          color="red"
                        >
                          Delete
                        </ActionButton>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              <div className="flex flex-col justify-between gap-3 border-t border-slate-800 px-5 py-4 sm:flex-row sm:items-center">
                <p className="text-xs text-slate-400">
                  Page {page} of {pages} · {total} matches
                </p>

                <div className="flex gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((current) => current - 1)}
                    className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <button
                    disabled={page >= pages}
                    onClick={() => setPage((current) => current + 1)}
                    className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
          <div className="my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold">
                  {{
                    create: "Create Match",
                    edit: "Edit Match Schedule",
                    result: "Submit Match Result",
                    referee: "Assign Referee",
                    postpone: "Postpone Match",
                    cancel: "Cancel Match",
                  }[modal]}
                </h2>

                {selectedMatch && (
                  <p className="mt-1 text-xs text-slate-400">
                    Match #{selectedMatch.matchNumber}
                  </p>
                )}
              </div>

              <button
                onClick={closeModal}
                className="rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                ×
              </button>
            </div>

            <div className="p-5">
              {/* Create */}
              {modal === "create" && (
                <form onSubmit={handleCreateMatch} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm text-slate-300">
                        Match Number *
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={matchNumber}
                        onChange={(e) => setMatchNumber(e.target.value)}
                        className="form-input"
                        placeholder="e.g. 1"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm text-slate-300">
                        Round *
                      </label>
                      <select
                        value={round}
                        onChange={(e) =>
                          setRound(e.target.value as MatchRound)
                        }
                        className="form-input"
                      >
                        {ROUND_OPTIONS.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-700 p-3">
                    <label className="flex items-center gap-2 text-sm text-slate-300">
                      <input
                        type="checkbox"
                        checked={isBye}
                        onChange={(e) => {
                          setIsBye(e.target.checked);
                          setHomeTeam("");
                          setAwayTeam("");
                        }}
                        className="accent-blue-500"
                      />
                      This is a bye / walkover match
                    </label>

                    <p className="mt-1 text-xs text-slate-500">
                      A bye match contains one approved team. A normal match
                      requires two different approved teams.
                    </p>
                  </div>

                  {loadingTeams ? (
                    <div className="rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-slate-400">
                      Loading approved tournament teams...
                    </div>
                  ) : teamError ? (
                    <div className="space-y-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3">
                      <p className="text-sm text-red-300">{teamError}</p>
                      <button
                        type="button"
                        onClick={loadTeams}
                        className="text-xs font-medium text-blue-400 hover:text-blue-300"
                      >
                        Try again
                      </button>
                    </div>
                  ) : teams.length === 0 ? (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-300">
                      No approved teams are available. Approve teams for this
                      tournament before creating matches.
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="mb-1 block text-sm text-slate-300">
                          {isBye ? "Bye Team *" : "Home Team *"}
                        </label>

                        <select
                          required
                          value={homeTeam}
                          onChange={(e) => setHomeTeam(e.target.value)}
                          className="form-input"
                        >
                          <option value="">Select a team</option>
                          {teams.map((team) => {
                            const teamId = getTeamId(team);

                            return (
                              <option key={teamId} value={teamId}>
                                {getTeamName(team)}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      {!isBye && (
                        <div>
                          <label className="mb-1 block text-sm text-slate-300">
                            Away Team *
                          </label>

                          <select
                            required
                            value={awayTeam}
                            onChange={(e) => setAwayTeam(e.target.value)}
                            className="form-input"
                          >
                            <option value="">Select an opponent</option>
                            {teams
                              .filter(
                                (team) => getTeamId(team) !== homeTeam
                              )
                              .map((team) => {
                                const teamId = getTeamId(team);

                                return (
                                  <option key={teamId} value={teamId}>
                                    {getTeamName(team)}
                                  </option>
                                );
                              })}
                          </select>
                        </div>
                      )}
                    </>
                  )}

                  <div>
                    <label className="mb-1 block text-sm text-slate-300">
                      Venue
                    </label>
                    <input
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      className="form-input"
                      placeholder="Match venue"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm text-slate-300">
                        Scheduled Date
                      </label>
                      <input
                        type="datetime-local"
                        value={scheduledAt}
                        onChange={(e) => setScheduledAt(e.target.value)}
                        className="form-input"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm text-slate-300">
                        Duration (minutes)
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(e.target.value)}
                        className="form-input"
                      />
                    </div>
                  </div>

                  <FormError error={error} />

                  <ModalButtons
                    onCancel={closeModal}
                    submitting={submitting}
                    submitLabel="Create Match"
                    submitDisabled={
                      loadingTeams ||
                      teams.length === 0 ||
                      Boolean(teamError)
                    }
                  />
                </form>
              )}

              {/* Edit */}
              {modal === "edit" && (
                <form onSubmit={handleEditMatch} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm text-slate-300">
                      Venue
                    </label>
                    <input
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      className="form-input"
                      placeholder="Match venue"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm text-slate-300">
                      Scheduled Date
                    </label>
                    <input
                      type="datetime-local"
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                      className="form-input"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm text-slate-300">
                      Duration (minutes)
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      className="form-input"
                    />
                  </div>

                  <FormError error={error} />

                  <ModalButtons
                    onCancel={closeModal}
                    submitting={submitting}
                    submitLabel="Save Changes"
                  />
                </form>
              )}

              {/* Result */}
              {modal === "result" && (
                <form onSubmit={handleSubmitResult} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg bg-slate-800 p-3">
                      <p className="mb-2 text-xs text-slate-400">
                        {getObjectName(selectedMatch?.homeTeam, "Home Team")}
                      </p>
                      <label className="mb-1 block text-sm text-slate-300">
                        Home Score
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={homeScore}
                        onChange={(e) => setHomeScore(e.target.value)}
                        className="form-input"
                      />
                    </div>

                    <div className="rounded-lg bg-slate-800 p-3">
                      <p className="mb-2 text-xs text-slate-400">
                        {getObjectName(selectedMatch?.awayTeam, "Away Team")}
                      </p>
                      <label className="mb-1 block text-sm text-slate-300">
                        Away Score
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={awayScore}
                        onChange={(e) => setAwayScore(e.target.value)}
                        className="form-input"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-sm font-semibold text-slate-300">
                      Penalty Shootout (optional)
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="number"
                        min="0"
                        value={penaltyHome}
                        onChange={(e) => setPenaltyHome(e.target.value)}
                        className="form-input"
                        placeholder="Home penalties"
                      />
                      <input
                        type="number"
                        min="0"
                        value={penaltyAway}
                        onChange={(e) => setPenaltyAway(e.target.value)}
                        className="form-input"
                        placeholder="Away penalties"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-sm font-semibold text-slate-300">
                      Cards
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <NumberField
                        label="Home Yellow Cards"
                        value={homeYellowCards}
                        onChange={setHomeYellowCards}
                      />
                      <NumberField
                        label="Away Yellow Cards"
                        value={awayYellowCards}
                        onChange={setAwayYellowCards}
                      />
                      <NumberField
                        label="Home Red Cards"
                        value={homeRedCards}
                        onChange={setHomeRedCards}
                      />
                      <NumberField
                        label="Away Red Cards"
                        value={awayRedCards}
                        onChange={setAwayRedCards}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm text-slate-300">
                      Match Report
                    </label>
                    <textarea
                      rows={3}
                      value={matchReport}
                      onChange={(e) => setMatchReport(e.target.value)}
                      className="form-input resize-y"
                      placeholder="Enter match summary or notes..."
                    />
                  </div>

                  <FormError error={error} />

                  <ModalButtons
                    onCancel={closeModal}
                    submitting={submitting}
                    submitLabel="Submit Result"
                  />
                </form>
              )}

              {/* Referee */}
              {modal === "referee" && (
                <form onSubmit={handleAssignReferee} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm text-slate-300">
                      Referee User ID *
                    </label>
                    <input
                      required
                      value={refereeId}
                      onChange={(e) => setRefereeId(e.target.value)}
                      className="form-input"
                      placeholder="Paste referee user ID"
                    />
                    <p className="mt-2 text-xs text-slate-500">
                      The referee must be an active referee assigned to this
                      tournament.
                    </p>
                  </div>

                  <FormError error={error} />

                  <ModalButtons
                    onCancel={closeModal}
                    submitting={submitting}
                    submitLabel="Assign Referee"
                  />
                </form>
              )}

              {/* Postpone */}
              {modal === "postpone" && (
                <form onSubmit={handlePostponeMatch} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm text-slate-300">
                      New Scheduled Date
                    </label>
                    <input
                      type="datetime-local"
                      value={postponeDate}
                      onChange={(e) => setPostponeDate(e.target.value)}
                      className="form-input"
                    />
                    <p className="mt-1 text-xs text-slate-500">
                      You can leave this empty if the new date has not been
                      decided.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm text-slate-300">
                      Admin Notes
                    </label>
                    <textarea
                      rows={3}
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      className="form-input resize-y"
                      placeholder="Reason for postponement..."
                    />
                  </div>

                  <FormError error={error} />

                  <ModalButtons
                    onCancel={closeModal}
                    submitting={submitting}
                    submitLabel="Postpone Match"
                  />
                </form>
              )}

              {/* Cancel */}
              {modal === "cancel" && (
                <form onSubmit={handleCancelMatch} className="space-y-4">
                  <p className="text-sm text-slate-400">
                    Are you sure you want to cancel this match? This action
                    changes its status to cancelled.
                  </p>

                  <div>
                    <label className="mb-1 block text-sm text-slate-300">
                      Admin Notes
                    </label>
                    <textarea
                      rows={3}
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      className="form-input resize-y"
                      placeholder="Reason for cancellation..."
                    />
                  </div>

                  <FormError error={error} />

                  <ModalButtons
                    onCancel={closeModal}
                    submitting={submitting}
                    submitLabel="Confirm Cancellation"
                    danger
                  />
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        .form-input {
          width: 100%;
          border: 1px solid rgb(51 65 85);
          border-radius: 0.5rem;
          background: rgb(2 6 23);
          color: white;
          padding: 0.65rem 0.75rem;
          font-size: 0.875rem;
          outline: none;
        }
        .form-input:focus {
          border-color: rgb(59 130 246);
          box-shadow: 0 0 0 1px rgb(59 130 246);
        }
        .form-input::placeholder {
          color: rgb(100 116 139);
        }
        .form-input option {
          background: rgb(15 23 42);
          color: white;
        }
      `}</style>
    </div>
  );
};

const SummaryCard = ({
  label,
  value,
  valueClass = "",
}: {
  label: string;
  value: number;
  valueClass?: string;
}) => (
  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
    <p className="text-sm text-slate-400">{label}</p>
    <p className={`mt-2 text-2xl font-bold ${valueClass}`}>{value}</p>
  </div>
);

const ActionButton = ({
  children,
  onClick,
  color = "slate",
  disabled = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  color?: "slate" | "blue" | "emerald" | "amber" | "rose" | "red";
  disabled?: boolean;
}) => {
  const styles: Record<string, string> = {
    slate:
      "border border-slate-700 text-slate-300 hover:bg-slate-800",
    blue:
      "bg-blue-600/15 text-blue-400 hover:bg-blue-600/25",
    emerald:
      "bg-emerald-600/15 text-emerald-400 hover:bg-emerald-600/25",
    amber:
      "border border-amber-500/30 text-amber-400 hover:bg-amber-500/10",
    rose:
      "border border-rose-500/30 text-rose-400 hover:bg-rose-500/10",
    red:
      "border border-red-500/30 text-red-400 hover:bg-red-500/10",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${styles[color]}`}
    >
      {children}
    </button>
  );
};

const FormError = ({ error }: { error: string }) =>
  error ? (
    <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
      {error}
    </div>
  ) : null;

const ModalButtons = ({
  onCancel,
  submitting,
  submitLabel,
  danger = false,
  submitDisabled = false,
}: {
  onCancel: () => void;
  submitting: boolean;
  submitLabel: string;
  danger?: boolean;
  submitDisabled?: boolean;
}) => (
  <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
    <button
      type="button"
      onClick={onCancel}
      disabled={submitting}
      className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
    >
      Close
    </button>

    <button
      type="submit"
      disabled={submitting || submitDisabled}
      className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
        danger
          ? "bg-red-600 hover:bg-red-500"
          : "bg-blue-600 hover:bg-blue-500"
      }`}
    >
      {submitting ? "Processing..." : submitLabel}
    </button>
  </div>
);

const NumberField = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) => (
  <div>
    <label className="mb-1 block text-xs text-slate-400">{label}</label>
    <input
      type="number"
      min="0"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="form-input"
    />
  </div>
);

export default MatchesManagement;
