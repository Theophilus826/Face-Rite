
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Users,
  ShieldCheck,
  Clock,
  XCircle,
  Search,
  Eye,
  Check,
  X,
  Trash2,
  RefreshCw,
  UserRound,
  CalendarDays,
  AlertCircle,
} from "lucide-react";

import {
  tournamentTeamService,
  type TournamentTeam,
} from "../services/tournamentTeamService";

type StatusFilter = "all" | "pending" | "approved" | "rejected";

const getTeamId = (team: TournamentTeam): string =>
  String(team._id || team.id || team.teamId || "");

const getTeamName = (team: TournamentTeam): string =>
  team.teamName ||
  team.name ||
  team.team?.teamName ||
  team.team?.name ||
  "Unnamed Team";

const getStatus = (team: TournamentTeam): string => {
  return String(team.approvalStatus || team.status || "pending").toLowerCase();
};

const getCaptainName = (team: TournamentTeam): string => {
  if (typeof team.captain === "string") return team.captain;

  return (
    team.captain?.fullName ||
    team.captain?.name ||
    team.captainName ||
    "Not assigned"
  );
};

const getCaptainEmail = (team: TournamentTeam): string => {
  if (typeof team.captain === "object" && team.captain) {
    return team.captain.email || "";
  }

  return "";
};

const getPlayers = (team: TournamentTeam): unknown[] => {
  return Array.isArray(team.players)
    ? team.players
    : Array.isArray(team.members)
      ? team.members
      : [];
};

const formatDate = (date?: string): string => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getPlayerName = (player: unknown): string => {
  if (typeof player === "string") return player;

  if (player && typeof player === "object") {
    const item = player as Record<string, unknown>;

    return String(
      item.fullName ||
      item.name ||
      [item.firstName, item.lastName].filter(Boolean).join(" ") ||
      item.email ||
      "Unnamed player"
    );
  }

  return "Unnamed player";
};

const getPlayerEmail = (player: unknown): string => {
  if (player && typeof player === "object") {
    const item = player as Record<string, unknown>;
    return String(item.email || "");
  }

  return "";
};

const statusStyles: Record<string, string> = {
  approved: "bg-green-100 text-green-700",
  accepted: "bg-green-100 text-green-700",
  pending: "bg-amber-100 text-amber-700",
  rejected: "bg-red-100 text-red-700",
  declined: "bg-red-100 text-red-700",
};

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        statusStyles[normalized] || "bg-gray-100 text-gray-600"
      }`}
    >
      {normalized}
    </span>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <h3 className="mt-2 text-2xl font-bold text-gray-900">{value}</h3>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

function TeamDetailsModal({
  team,
  onClose,
}: {
  team: TournamentTeam;
  onClose: () => void;
}) {
  const players = getPlayers(team);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="sticky top-0 flex items-center justify-between border-b bg-white px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Team Details
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Registration information and team members
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
            aria-label="Close team details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-2xl font-bold text-gray-900">
                {getTeamName(team)}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Team ID: {getTeamId(team) || "Unavailable"}
              </p>
            </div>

            <StatusBadge status={getStatus(team)} />
          </div>

          <div className="grid gap-4 rounded-xl bg-gray-50 p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase text-gray-500">
                Team Captain
              </p>
              <p className="mt-2 font-semibold text-gray-900">
                {getCaptainName(team)}
              </p>
              {getCaptainEmail(team) && (
                <p className="mt-1 text-sm text-gray-500">
                  {getCaptainEmail(team)}
                </p>
              )}
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-gray-500">
                Registration Date
              </p>
              <p className="mt-2 font-semibold text-gray-900">
                {formatDate(team.createdAt)}
              </p>
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h4 className="font-semibold text-gray-900">
                Registered Players
              </h4>
              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                {players.length} players
              </span>
            </div>

            {players.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 py-8 text-center">
                <Users className="mx-auto text-gray-300" size={28} />
                <p className="mt-2 text-sm text-gray-500">
                  No player information available.
                </p>
              </div>
            ) : (
              <div className="divide-y rounded-xl border border-gray-100">
                {players.map((player, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-3"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                      <UserRound size={17} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900">
                        {getPlayerName(player)}
                      </p>
                      {getPlayerEmail(player) && (
                        <p className="truncate text-xs text-gray-500">
                          {getPlayerEmail(player)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border-t px-6 py-4 text-right">
          <button
            onClick={onClose}
            className="rounded-lg bg-gray-100 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TournamentTeams() {
  const { id: tournamentId } = useParams<{ id: string }>();

  const [teams, setTeams] = useState<TournamentTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedTeam, setSelectedTeam] = useState<TournamentTeam | null>(
    null
  );
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadTeams = useCallback(async (showRefresh = false) => {
    if (!tournamentId) {
      setError("Tournament ID is missing.");
      setLoading(false);
      return;
    }

    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const result =
        await tournamentTeamService.getTournamentTeams(tournamentId);

      setTeams(Array.isArray(result) ? result : []);
    } catch (err) {
      console.error("Failed to load tournament teams:", err);
      setError("Unable to load tournament teams. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tournamentId]);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  useEffect(() => {
    if (!success) return;

    const timer = window.setTimeout(() => setSuccess(""), 3500);
    return () => window.clearTimeout(timer);
  }, [success]);

  const stats = useMemo(() => {
    return {
      total: teams.length,
      pending: teams.filter((team) => getStatus(team) === "pending").length,
      approved: teams.filter((team) =>
        ["approved", "accepted"].includes(getStatus(team))
      ).length,
      rejected: teams.filter((team) =>
        ["rejected", "declined"].includes(getStatus(team))
      ).length,
    };
  }, [teams]);

  const filteredTeams = useMemo(() => {
    return teams.filter((team) => {
      const name = getTeamName(team).toLowerCase();
      const captain = getCaptainName(team).toLowerCase();
      const query = search.toLowerCase().trim();
      const status = getStatus(team);

      const matchesSearch =
        !query ||
        name.includes(query) ||
        captain.includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "approved" &&
          ["approved", "accepted"].includes(status)) ||
        (statusFilter === "rejected" &&
          ["rejected", "declined"].includes(status)) ||
        status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [teams, search, statusFilter]);

  const handleViewTeam = async (team: TournamentTeam) => {
    const teamId = getTeamId(team);

    if (!teamId || !tournamentId) {
      setSelectedTeam(team);
      return;
    }

    try {
      const response =
        await tournamentTeamService.getTournamentTeamById(
          tournamentId,
          teamId
        );

      const detail =
        response &&
        typeof response === "object" &&
        "data" in response
          ? (response as { data: TournamentTeam }).data
          : (response as TournamentTeam);

      setSelectedTeam(detail || team);
    } catch (err) {
      console.error("Failed to load team details:", err);
      setSelectedTeam(team);
    }
  };

  const handleApprove = async (team: TournamentTeam) => {
    const teamId = getTeamId(team);

    if (!tournamentId || !teamId) return;

    try {
      setProcessingId(teamId);
      setError("");

      await tournamentTeamService.approveTournamentTeam(
        tournamentId,
        teamId
      );

      setSuccess(`${getTeamName(team)} has been approved.`);
      await loadTeams(true);
    } catch (err) {
      console.error("Failed to approve team:", err);
      setError("Unable to approve this team. Please try again.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (team: TournamentTeam) => {
    const teamId = getTeamId(team);

    if (!tournamentId || !teamId) return;

    const confirmed = window.confirm(
      `Are you sure you want to reject ${getTeamName(team)}?`
    );

    if (!confirmed) return;

    try {
      setProcessingId(teamId);
      setError("");

      await tournamentTeamService.rejectTournamentTeam(
        tournamentId,
        teamId
      );

      setSuccess(`${getTeamName(team)} has been rejected.`);
      await loadTeams(true);
    } catch (err) {
      console.error("Failed to reject team:", err);
      setError("Unable to reject this team. Please try again.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleRemove = async (team: TournamentTeam) => {
    const teamId = getTeamId(team);

    if (!tournamentId || !teamId) return;

    const confirmed = window.confirm(
      `Remove ${getTeamName(team)} from this tournament? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setProcessingId(teamId);
      setError("");

      await tournamentTeamService.removeTournamentTeam(
        tournamentId,
        teamId
      );

      setTeams((current) =>
        current.filter((item) => getTeamId(item) !== teamId)
      );

      if (selectedTeam && getTeamId(selectedTeam) === teamId) {
        setSelectedTeam(null);
      }

      setSuccess(`${getTeamName(team)} has been removed.`);
    } catch (err) {
      console.error("Failed to remove team:", err);
      setError("Unable to remove this team. Please try again.");
    } finally {
      setProcessingId(null);
    }
  };

  const renderActions = (team: TournamentTeam) => {
    const status = getStatus(team);
    const teamId = getTeamId(team);
    const isProcessing = processingId === teamId;

    return (
      <div className="flex items-center gap-2">
        <button
          onClick={() => handleViewTeam(team)}
          title="View team"
          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
        >
          <Eye size={16} />
        </button>

        {status === "pending" && (
          <>
            <button
              onClick={() => handleApprove(team)}
              disabled={isProcessing}
              title="Approve team"
              className="rounded-lg bg-green-50 p-2 text-green-700 hover:bg-green-100 disabled:opacity-50"
            >
              <Check size={16} />
            </button>

            <button
              onClick={() => handleReject(team)}
              disabled={isProcessing}
              title="Reject team"
              className="rounded-lg bg-red-50 p-2 text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              <X size={16} />
            </button>
          </>
        )}

        <button
          onClick={() => handleRemove(team)}
          disabled={isProcessing}
          title="Remove team"
          className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
        >
          <Trash2 size={16} />
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div>
          <Link
            to="/director/tournaments"
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900"
          >
            <ArrowLeft size={16} />
            Back to Tournaments
          </Link>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                Teams Management
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Review registrations and manage tournament teams.
              </p>
            </div>

            <button
              onClick={() => loadTeams(true)}
              disabled={refreshing || loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        {/* Notifications */}
        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button
              onClick={() => setError("")}
              className="ml-auto"
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <Check size={18} />
            <span>{success}</span>
            <button
              onClick={() => setSuccess("")}
              className="ml-auto"
              aria-label="Dismiss notification"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Teams"
            value={stats.total}
            icon={Users}
            color="bg-blue-50 text-blue-600"
          />
          <StatCard
            label="Pending Approval"
            value={stats.pending}
            icon={Clock}
            color="bg-amber-50 text-amber-600"
          />
          <StatCard
            label="Approved Teams"
            value={stats.approved}
            icon={ShieldCheck}
            color="bg-green-50 text-green-600"
          />
          <StatCard
            label="Rejected Teams"
            value={stats.rejected}
            icon={XCircle}
            color="bg-red-50 text-red-600"
          />
        </div>

        {/* Team list */}
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-gray-100 p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-bold text-gray-900">Registered Teams</h2>
              <p className="mt-1 text-sm text-gray-500">
                {filteredTeams.length} team
                {filteredTeams.length !== 1 ? "s" : ""} found
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search teams or captains..."
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-64"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as StatusFilter)
                }
                className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <RefreshCw className="animate-spin text-blue-600" size={28} />
              <p className="mt-3 text-sm text-gray-500">
                Loading tournament teams...
              </p>
            </div>
          ) : filteredTeams.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
              <div className="rounded-full bg-gray-100 p-4">
                <Users size={28} className="text-gray-400" />
              </div>
              <h3 className="mt-4 font-semibold text-gray-900">
                No teams found
              </h3>
              <p className="mt-1 max-w-sm text-sm text-gray-500">
                {teams.length === 0
                  ? "There are no teams registered for this tournament yet."
                  : "Try changing your search or status filter."}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full text-left">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Team</th>
                      <th className="px-6 py-4 font-semibold">Captain</th>
                      <th className="px-6 py-4 font-semibold">Players</th>
                      <th className="px-6 py-4 font-semibold">Registered</th>
                      <th className="px-6 py-4 font-semibold">Status</th>
                      <th className="px-6 py-4 text-right font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {filteredTeams.map((team, index) => (
                      <tr
                        key={getTeamId(team) || index}
                        className="hover:bg-gray-50/70"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 font-bold text-blue-600">
                              {getTeamName(team).charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">
                                {getTeamName(team)}
                              </p>
                              <p className="mt-1 text-xs text-gray-400">
                                ID: {getTeamId(team) || "—"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4 text-sm text-gray-600">
                          <p className="font-medium text-gray-800">
                            {getCaptainName(team)}
                          </p>
                          {getCaptainEmail(team) && (
                            <p className="mt-1 text-xs text-gray-400">
                              {getCaptainEmail(team)}
                            </p>
                          )}
                        </td>

                        <td className="px-6 py-4 text-sm text-gray-600">
                          {getPlayers(team).length}
                        </td>

                        <td className="px-6 py-4 text-sm text-gray-600">
                          <span className="inline-flex items-center gap-2">
                            <CalendarDays size={15} className="text-gray-400" />
                            {formatDate(team.createdAt)}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <StatusBadge status={getStatus(team)} />
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex justify-end">
                            {renderActions(team)}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="divide-y divide-gray-100 lg:hidden">
                {filteredTeams.map((team, index) => (
                  <div
                    key={getTeamId(team) || index}
                    className="space-y-4 p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-bold text-blue-600">
                          {getTeamName(team).charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-gray-900">
                            {getTeamName(team)}
                          </p>
                          <p className="mt-1 truncate text-xs text-gray-400">
                            {getTeamId(team) || "No team ID"}
                          </p>
                        </div>
                      </div>

                      <StatusBadge status={getStatus(team)} />
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-gray-400">Captain</p>
                        <p className="mt-1 font-medium text-gray-700">
                          {getCaptainName(team)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400">Players</p>
                        <p className="mt-1 font-medium text-gray-700">
                          {getPlayers(team).length}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400">Registered</p>
                        <p className="mt-1 font-medium text-gray-700">
                          {formatDate(team.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-end border-t border-gray-100 pt-3">
                      {renderActions(team)}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {selectedTeam && (
        <TeamDetailsModal
          team={selectedTeam}
          onClose={() => setSelectedTeam(null)}
        />
      )}
    </div>
  );
}
