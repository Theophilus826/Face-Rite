import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeftRight,
  RefreshCw,
  Search,
  Send,
  X,
} from "lucide-react";

import { useTeam } from "./TeamContext";
import { getTeamPlayers, type Player } from "../services/playerService";
import {
  playerTransferService,
  type PlayerTransfer,
} from "../services/playerTransferService";

const getEntityId = (value: any): string => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value._id || value.id || "";
};

const getEntityName = (value: any, fallback = "Unknown"): string => {
  if (!value) return fallback;
  if (typeof value === "string") return value;
  return value.name || value.fullName || value.teamName || fallback;
};

export default function PlayerTransfers() {
  const { selectedTeamId, selectedTeam, teams } = useTeam();
  const [players, setPlayers] = useState<Player[]>([]);
  const [transfers, setTransfers] = useState<PlayerTransfer[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [destinationTeamId, setDestinationTeamId] = useState("");
  const [reason, setReason] = useState("");

  const destinationTeams = teams.filter(
    (team) =>
      team._id !== selectedTeamId &&
      (!team.approvalStatus ||
        team.approvalStatus === "approved")
  );

  const loadData = useCallback(async () => {
    if (!selectedTeamId) {
      setPlayers([]);
      setTransfers([]);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const [playerResult, transferResult] = await Promise.all([
        getTeamPlayers(selectedTeamId, {
          search,
          status: "active",
          limit: 100,
        }),
        playerTransferService.getTeamTransfers(selectedTeamId),
      ]);

      setPlayers(playerResult.players || []);
      setTransfers(transferResult.transfers || []);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load player transfers."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedTeamId, search]);

  useEffect(() => {
    const timer = window.setTimeout(loadData, 300);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const openTransferModal = (player: Player) => {
    setSelectedPlayer(player);
    setDestinationTeamId("");
    setReason("");
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const submitTransfer = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedPlayer || !destinationTeamId) {
      setError("Select a player and destination team.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      await playerTransferService.requestTransfer({
        playerId: selectedPlayer._id,
        toTeamId: destinationTeamId,
        reason: reason.trim() || undefined,
      });
      setSuccess("Transfer request submitted for director approval.");
      setShowModal(false);
      await loadData();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to submit transfer request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const cancelTransfer = async (transferId: string) => {
    if (!window.confirm("Cancel this transfer request?")) return;

    try {
      setSubmitting(true);
      setError("");
      await playerTransferService.cancelTransfer(transferId);
      setSuccess("Transfer request cancelled.");
      await loadData();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to cancel transfer request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTransfers = transfers.filter(
    (transfer) => !statusFilter || transfer.status === statusFilter
  );

  if (!selectedTeamId) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <ArrowLeftRight className="mx-auto text-slate-400" size={36} />
        <h2 className="mt-3 font-bold text-slate-800">Select a team</h2>
        <p className="mt-1 text-sm text-slate-500">
          Choose a team before managing player transfers.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-blue-600">TEAM MANAGEMENT</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Player Transfers
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Request player moves and track transfer status for {selectedTeam?.name || "your team"}.
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_1.35fr]">
        <section className="rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 p-5">
            <h2 className="font-bold text-slate-900">Active Players</h2>
            <div className="relative mt-3">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search players..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-56 items-center justify-center text-sm text-slate-500">
              <RefreshCw className="mr-2 animate-spin text-blue-600" size={18} />
              Loading players...
            </div>
          ) : players.length === 0 ? (
            <div className="py-14 text-center text-sm text-slate-500">No active players found.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {players.map((player) => (
                <div key={player._id} className="flex items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{player.fullName}</p>
                    <p className="text-xs capitalize text-slate-500">
                      {player.position} · #{player.jerseyNumber ?? "—"}
                    </p>
                  </div>
                  <button
                    onClick={() => openTransferModal(player)}
                    className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                  >
                    <Send size={15} />
                    Transfer
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5">
            <h2 className="font-bold text-slate-900">Transfer Requests</h2>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {filteredTransfers.length === 0 ? (
            <div className="py-14 text-center text-sm text-slate-500">
              No transfer requests found.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredTransfers.map((transfer) => {
                const outgoing =
                  getEntityId(transfer.fromTeam) === selectedTeamId;

                return (
                  <div key={transfer._id} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {getEntityName(transfer.player)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {getEntityName(transfer.fromTeam)} → {getEntityName(transfer.toTeam)}
                        </p>
                        {transfer.reason && (
                          <p className="mt-2 text-sm text-slate-600">{transfer.reason}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusBadge(transfer.status)}`}>
                          {transfer.status}
                        </span>
                        {outgoing && transfer.status === "pending" && (
                          <button
                            onClick={() => cancelTransfer(transfer._id)}
                            disabled={submitting}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {showModal && selectedPlayer && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={submitTransfer}
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">New transfer</p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">{selectedPlayer.fullName}</h2>
              </div>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
              )}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Destination team *</label>
                <select
                  value={destinationTeamId}
                  onChange={(event) => setDestinationTeamId(event.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                >
                  <option value="">Select a team</option>
                  {destinationTeams.map((team) => (
                    <option key={team._id} value={team._id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Reason</label>
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  rows={4}
                  placeholder="Optional reason for this transfer"
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">
              <button type="button" onClick={() => setShowModal(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || destinationTeams.length === 0}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Submit Request"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function statusBadge(status: PlayerTransfer["status"]) {
  if (status === "approved") return "bg-emerald-100 text-emerald-700";
  if (status === "rejected") return "bg-red-100 text-red-700";
  if (status === "cancelled") return "bg-slate-100 text-slate-600";
  return "bg-amber-100 text-amber-700";
}
