import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ClipboardList,
  Clock,
  MapPin,
  RefreshCw,
  Shield,
  Users,
} from "lucide-react";

import { useTeam } from "./TeamContext";
import {
  teamService,
  type TeamFixture,
  type TeamMatchdayPlayer,
} from "../services/teamService";

type TournamentEntry = {
  _id: string;
  team: string;
  teamName: string;
  registeredPlayers: TeamMatchdayPlayer[];
};

const isTournamentEntry = (
  value: TeamFixture["homeTeam"] | TeamFixture["awayTeam"]
): value is TournamentEntry => typeof value === "object" && value !== null;

const getPlayerId = (
  value: TeamMatchdayPlayer | string
): string => typeof value === "string" ? value : value._id;

const formatDate = (date?: string | null) => {
  if (!date) return "Date not scheduled";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Invalid date";
  return parsed.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const canEditSquad = (status: string) =>
  ["pending", "scheduled", "postponed"].includes(status.toLowerCase());

export default function MatchdaySquad() {
  const { selectedTeamId, selectedTeam } = useTeam();
  const [fixtures, setFixtures] = useState<TeamFixture[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState("");
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadFixtures = useCallback(async () => {
    if (!selectedTeamId) {
      setFixtures([]);
      setSelectedMatchId("");
      setSelectedPlayerIds([]);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const result = await teamService.getFixtures(selectedTeamId);
      setFixtures(result);
      setSelectedMatchId((current) =>
        result.some((fixture) => fixture._id === current)
          ? current
          : result.find((fixture) => canEditSquad(fixture.status))?._id ||
            ""
      );
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load matchday fixtures."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedTeamId]);

  useEffect(() => {
    void loadFixtures();
  }, [loadFixtures]);

  const selectedMatch = fixtures.find(
    (fixture) => fixture._id === selectedMatchId
  );

  const teamEntry = useMemo(() => {
    if (!selectedMatch || !selectedTeamId) return null;
    const home = isTournamentEntry(selectedMatch.homeTeam)
      ? selectedMatch.homeTeam
      : null;
    const away = isTournamentEntry(selectedMatch.awayTeam)
      ? selectedMatch.awayTeam
      : null;
    return home?.team === selectedTeamId
      ? home
      : away?.team === selectedTeamId
        ? away
        : null;
  }, [selectedMatch, selectedTeamId]);

  const availablePlayers = useMemo(
    () =>
      (teamEntry?.registeredPlayers || []).filter(
        (player): player is TeamMatchdayPlayer =>
          typeof player !== "string" &&
          player.registrationStatus === "active"
      ),
    [teamEntry]
  );

  useEffect(() => {
    if (!selectedMatch || !teamEntry) {
      setSelectedPlayerIds([]);
      return;
    }

    const savedIds = (selectedMatch.lineups || [])
      .filter((lineup) => lineup.team === teamEntry._id)
      .map((lineup) => getPlayerId(lineup.player));
    const allowedIds = new Set(availablePlayers.map((player) => player._id));
    setSelectedPlayerIds(savedIds.filter((id) => allowedIds.has(id)));
  }, [selectedMatch?._id, teamEntry?._id, availablePlayers]);

  const editableFixtures = fixtures.filter((fixture) =>
    canEditSquad(fixture.status)
  );

  const togglePlayer = (playerId: string) => {
    setSelectedPlayerIds((current) =>
      current.includes(playerId)
        ? current.filter((id) => id !== playerId)
        : current.length < 7
          ? [...current, playerId]
          : current
    );
    setSuccess("");
  };

  const saveSquad = async () => {
    if (!selectedTeamId || !selectedMatch) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");
      await teamService.updateMatchdaySquad(
        selectedTeamId,
        selectedMatch._id,
        selectedPlayerIds
      );
      setSuccess("Matchday squad saved.");
      await loadFixtures();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to save the matchday squad."
      );
    } finally {
      setSaving(false);
    }
  };

  if (!selectedTeamId) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <ClipboardList className="mx-auto text-slate-400" size={36} />
        <h2 className="mt-3 font-bold text-slate-800">Select a team</h2>
        <p className="mt-1 text-sm text-slate-500">
          Choose a team before preparing a matchday squad.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-blue-600">
            MATCH MANAGEMENT
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Matchday Squad
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Select up to 7 active, tournament-registered players for{" "}
            {selectedTeam?.name || "your team"}.
          </p>
        </div>
        <button
          type="button"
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
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}
      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {success}
        </div>
      )}

      {loading && fixtures.length === 0 ? (
        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
          <RefreshCw className="mr-2 animate-spin text-blue-600" size={18} />
          Loading matches...
        </div>
      ) : editableFixtures.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <CalendarDays className="mx-auto text-slate-300" size={38} />
          <h2 className="mt-3 font-semibold text-slate-800">
            No upcoming matches
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Matchday squads are available for scheduled or pending fixtures.
          </p>
        </div>
      ) : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <label className="block text-sm font-semibold text-slate-700">
              Select match
              <select
                value={selectedMatchId}
                onChange={(event) => {
                  setSelectedMatchId(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 sm:max-w-2xl"
              >
                {editableFixtures.map((fixture) => (
                  <option key={fixture._id} value={fixture._id}>
                    {fixture.tournament?.name || "Tournament"} · Match{" "}
                    {fixture.matchNumber} ·{" "}
                    {formatDate(fixture.scheduledAt)}
                  </option>
                ))}
              </select>
            </label>

            {selectedMatch && (
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-sm text-slate-500">
                <span className="flex items-center gap-2">
                  <CalendarDays size={16} />
                  {selectedMatch.round.replaceAll("_", " ")}
                </span>
                <span className="flex items-center gap-2">
                  <Clock size={16} />
                  {formatDate(selectedMatch.scheduledAt)}
                </span>
                {selectedMatch.venue && (
                  <span className="flex items-center gap-2">
                    <MapPin size={16} />
                    {selectedMatch.venue}
                  </span>
                )}
              </div>
            )}
          </section>

          {selectedMatch && (
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div>
                  <h2 className="font-bold text-slate-900">
                    Registered tournament players
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {selectedPlayerIds.length} of 7 selected
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPlayerIds([])}
                  disabled={selectedPlayerIds.length === 0}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  Clear selection
                </button>
              </div>

              {!teamEntry ? (
                <div className="p-8 text-center text-sm text-red-600">
                  This fixture is not linked to an approved tournament entry for your selected team.
                </div>
              ) : availablePlayers.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No active players are available in this tournament roster.
                </div>
              ) : (
                <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
                  {availablePlayers.map((player) => {
                    const selected = selectedPlayerIds.includes(player._id);
                    return (
                      <button
                        key={player._id}
                        type="button"
                        onClick={() => togglePlayer(player._id)}
                        disabled={!selected && selectedPlayerIds.length >= 7}
                        aria-pressed={selected}
                        className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                          selected
                            ? "border-blue-300 bg-blue-50"
                            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                        } disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 font-bold text-slate-600">
                          {player.photo ? (
                            <img
                              src={player.photo}
                              alt={player.fullName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            player.fullName.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-slate-900">
                            {player.fullName}
                          </p>
                          <p className="text-xs capitalize text-slate-500">
                            {player.position || "Player"}
                            {player.jerseyNumber != null
                              ? ` · #${player.jerseyNumber}`
                              : ""}
                          </p>
                        </div>
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-slate-300 text-transparent"
                          }`}
                        >
                          <Check size={14} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-center gap-2 text-xs text-slate-500">
                  <Users size={15} />
                  Only active players registered for this tournament can be selected.
                </p>
                <button
                  type="button"
                  onClick={() => void saveSquad()}
                  disabled={saving || !teamEntry}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving && (
                    <RefreshCw size={17} className="animate-spin" />
                  )}
                  {saving ? "Saving..." : "Save Matchday Squad"}
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
