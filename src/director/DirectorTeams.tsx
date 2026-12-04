
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { directorService } from "../services/directorService";
import { tournamentTeamService } from "../services/tournamentTeamService";
import type { TournamentTeam } from "../services/tournamentTeamService";

type ManagedTournament = {
  _id?: string;
  id?: string;
  tournamentId?: string;
  name?: string;
  title?: string;
  tournamentName?: string;
};

type FilterStatus = "all" | "pending" | "approved" | "rejected";

function getTeamId(team: TournamentTeam) {
  return String(team._id ?? team.id ?? team.teamId ?? "");
}

function getTeamName(team: TournamentTeam) {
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
}

function getTeamStatus(team: TournamentTeam) {
  return String(
    team.approvalStatus ?? team.status ?? "pending"
  ).toLowerCase();
}

function getCaptainName(team: TournamentTeam) {
  const captain = team.captain;

  if (typeof captain === "string" && captain.trim()) {
    return captain.trim();
  }

  if (captain && typeof captain === "object") {
    const captainName =
      "name" in captain && typeof captain.name === "string"
        ? captain.name.trim()
        : "fullName" in captain && typeof captain.fullName === "string"
          ? captain.fullName.trim()
          : "";

    if (captainName) {
      return captainName;
    }
  }

  if (typeof team.captainName === "string" && team.captainName.trim()) {
    return team.captainName.trim();
  }

  return "Not provided";
}

function getMemberCount(team: TournamentTeam) {
  if (Array.isArray(team.players)) {
    return team.players.length;
  }

  if (Array.isArray(team.members)) {
    return team.members.length;
  }

  return 0;
}

function getTournamentId(tournament: ManagedTournament) {
  return String(
    tournament._id ?? tournament.id ?? tournament.tournamentId ?? ""
  );
}

function getTournamentName(tournament: ManagedTournament) {
  return String(
    tournament.name ??
      tournament.title ??
      tournament.tournamentName ??
      "Untitled tournament"
  );
}

function statusClass(status: string) {
  if (status === "approved" || status === "accepted") {
    return "bg-green-100 text-green-700";
  }

  if (status === "rejected" || status === "declined") {
    return "bg-red-100 text-red-700";
  }

  return "bg-amber-100 text-amber-700";
}

export default function DirectorTeams() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedTournamentId = searchParams.get("tournamentId") ?? "";

  const [tournaments, setTournaments] = useState<ManagedTournament[]>([]);
  const [teams, setTeams] = useState<TournamentTeam[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterStatus>("all");

  const [loadingTournaments, setLoadingTournaments] = useState(true);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyTeamId, setBusyTeamId] = useState("");

  const loadTournaments = useCallback(async () => {
    setLoadingTournaments(true);
    setError("");

    try {
      const data = await directorService.getMyTournaments();
      const available = (Array.isArray(data) ? data : []) as ManagedTournament[];

      setTournaments(available);

      // If no tournament is selected, choose the first managed tournament.
      if (!selectedTournamentId && available.length > 0) {
        const firstId = getTournamentId(available[0]);

        if (firstId) {
          setSearchParams({ tournamentId: firstId }, { replace: true });
        }
      }
    } catch (err) {
      console.error("Failed to load tournaments:", err);
      setError("Unable to load your tournaments.");
    } finally {
      setLoadingTournaments(false);
    }
  }, [selectedTournamentId, setSearchParams]);

  const loadTeams = useCallback(async () => {
    if (!selectedTournamentId) {
      setTeams([]);
      return;
    }

    setLoadingTeams(true);
    setError("");
    setActionError("");

    try {
      const data = await tournamentTeamService.getTournamentTeams(
        selectedTournamentId
      );

      setTeams(data);
    } catch (err) {
      console.error("Failed to load tournament teams:", err);
      setError("Unable to load teams. Check your access permissions and try again.");
    } finally {
      setLoadingTeams(false);
    }
  }, [selectedTournamentId]);

  useEffect(() => {
    void loadTournaments();
  }, [loadTournaments]);

  useEffect(() => {
    void loadTeams();
  }, [loadTeams]);

  const selectedTournament = tournaments.find(
    (tournament) => getTournamentId(tournament) === selectedTournamentId
  );

  const filteredTeams = useMemo(() => {
    return teams.filter((team) => {
      const name = getTeamName(team).toLowerCase();
      const captain = getCaptainName(team).toLowerCase();
      const query = search.toLowerCase();

      const matchesSearch =
        name.includes(query) || captain.includes(query);

      const status = getTeamStatus(team);

      const matchesFilter =
        filter === "all" ||
        (filter === "pending" && status === "pending") ||
        (filter === "approved" &&
          (status === "approved" || status === "accepted")) ||
        (filter === "rejected" &&
          (status === "rejected" || status === "declined"));

      return matchesSearch && matchesFilter;
    });
  }, [teams, search, filter]);

  const pendingCount = teams.filter(
    (team) => getTeamStatus(team) === "pending"
  ).length;

  const approvedCount = teams.filter((team) =>
    ["approved", "accepted"].includes(getTeamStatus(team))
  ).length;

  const rejectedCount = teams.filter((team) =>
    ["rejected", "declined"].includes(getTeamStatus(team))
  ).length;

  function selectTournament(tournamentId: string) {
    setSearchParams(
      tournamentId ? { tournamentId } : {},
      { replace: true }
    );
  }

  async function handleTeamAction(
    teamId: string,
    action: "approve" | "reject" | "remove"
  ) {
    if (!selectedTournamentId || !teamId) return;

    const team = teams.find((item) => getTeamId(item) === teamId);
    const teamName = team ? getTeamName(team) : "this team";

    if (
      action === "remove" &&
      !window.confirm(`Are you sure you want to remove ${teamName}?`)
    ) {
      return;
    }

    setBusyTeamId(teamId);
    setActionError("");

    try {
      if (action === "approve") {
        await tournamentTeamService.approveTournamentTeam(
          selectedTournamentId,
          teamId
        );
      } else if (action === "reject") {
        await tournamentTeamService.rejectTournamentTeam(
          selectedTournamentId,
          teamId
        );
      } else {
        await tournamentTeamService.removeTournamentTeam(
          selectedTournamentId,
          teamId
        );
      }

      await loadTeams();
    } catch (err) {
      console.error(`Failed to ${action} team:`, err);
      setActionError(
        `Unable to ${action} this team. You may not have permission to perform this action.`
      );
    } finally {
      setBusyTeamId("");
    }
  }

  if (loadingTournaments) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <p className="text-gray-500">Loading your tournaments...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Teams Management
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Review team registrations and manage their approval status.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <button
              onClick={() => {
                if (selectedTournamentId) void loadTeams();
                else void loadTournaments();
              }}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {tournaments.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
          <h2 className="font-semibold text-gray-800">
            No tournaments assigned
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            You need to be assigned to a tournament before you can manage its teams.
          </p>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <label
              htmlFor="tournament"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Select tournament
            </label>

            <select
              id="tournament"
              value={selectedTournamentId}
              onChange={(event) => selectTournament(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 md:max-w-xl"
            >
              <option value="">Choose a tournament</option>
              {tournaments.map((tournament) => {
                const id = getTournamentId(tournament);

                return (
                  <option key={id} value={id}>
                    {getTournamentName(tournament)}
                  </option>
                );
              })}
            </select>

            {selectedTournament && (
              <p className="mt-2 text-xs text-gray-500">
                Managing: {getTournamentName(selectedTournament)}
              </p>
            )}
          </div>

          {selectedTournamentId && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Total teams" value={teams.length} />
                <StatCard label="Pending" value={pendingCount} />
                <StatCard label="Approved" value={approvedCount} />
                <StatCard label="Rejected" value={rejectedCount} />
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search teams or captains..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 lg:max-w-sm"
                  />

                  <div className="flex flex-wrap gap-2">
                    {(
                      ["all", "pending", "approved", "rejected"] as FilterStatus[]
                    ).map((item) => (
                      <button
                        key={item}
                        onClick={() => setFilter(item)}
                        className={`rounded-lg px-3 py-2 text-sm font-medium capitalize ${
                          filter === item
                            ? "bg-blue-600 text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                {actionError && (
                  <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {actionError}
                  </p>
                )}

                {loadingTeams ? (
                  <div className="py-12 text-center text-sm text-gray-500">
                    Loading teams...
                  </div>
                ) : filteredTeams.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="font-medium text-gray-700">
                      No teams found
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Try another search or filter.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[750px] text-left text-sm">
                      <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                        <tr>
                          <th className="px-4 py-3">Team</th>
                          <th className="px-4 py-3">Captain</th>
                          <th className="px-4 py-3">Members</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-gray-100">
                        {filteredTeams.map((team) => {
                          const teamId = getTeamId(team);
                          const status = getTeamStatus(team);
                          const isBusy = busyTeamId === teamId;

                          return (
                            <tr key={teamId} className="hover:bg-gray-50">
                              <td className="px-4 py-4 font-semibold text-gray-800">
                                {getTeamName(team)}
                              </td>

                              <td className="px-4 py-4 text-gray-600">
                                {getCaptainName(team)}
                              </td>

                              <td className="px-4 py-4 text-gray-600">
                                {getMemberCount(team)}
                              </td>

                              <td className="px-4 py-4">
                                <span
                                  className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass(status)}`}
                                >
                                  {status}
                                </span>
                              </td>

                              <td className="px-4 py-4">
                                <div className="flex justify-end gap-2">
                                  {status === "pending" && (
                                    <>
                                      <button
                                        disabled={isBusy}
                                        onClick={() =>
                                          void handleTeamAction(teamId, "approve")
                                        }
                                        className="rounded-md bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                                      >
                                        Approve
                                      </button>

                                      <button
                                        disabled={isBusy}
                                        onClick={() =>
                                          void handleTeamAction(teamId, "reject")
                                        }
                                        className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                                      >
                                        Reject
                                      </button>
                                    </>
                                  )}

                                  <button
                                    disabled={isBusy}
                                    onClick={() =>
                                      void handleTeamAction(teamId, "remove")
                                    }
                                    className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                                  >
                                    Remove
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}
