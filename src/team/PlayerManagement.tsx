
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  UserPlus,
  RefreshCw,
  ArrowLeftRight,
} from "lucide-react";

import { useTeam } from "./TeamContext";
import {
  getTeamPlayers,
  deletePlayer,
  updatePlayerStatus,
  type Player,
} from "../services/playerService";

import PlayerList from "./PlayerList";
import PlayerRegistration from "./PlayerRegistration";
import PlayerDetails from "./PlayerDetails";
import PlayerEdit from "./PlayerEdit";

type Tab = "players" | "transfers";

export default function PlayerManagement() {
  const { selectedTeamId } = useTeam();

  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [position, setPosition] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [activeTab, setActiveTab] = useState<Tab>("players");
  const [showRegistration, setShowRegistration] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);

  const loadPlayers = useCallback(async () => {
    if (!selectedTeamId) {
      setPlayers([]);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result = await getTeamPlayers(selectedTeamId, {
        search,
        position,
        status,
        page,
        limit: 10,
      });

      setPlayers(result.players || []);
      setTotal(result.total ?? result.count ?? 0);
      setPages(result.pages ?? 1);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to load players."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedTeamId, search, position, status, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadPlayers();
    }, 300);

    return () => window.clearTimeout(timer);
  }, [loadPlayers]);

  useEffect(() => {
    setPage(1);
  }, [search, position, status, selectedTeamId]);

  const handleDelete = async (player: Player) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${player.fullName}?`
    );

    if (!confirmed || !selectedTeamId) return;

    try {
      await deletePlayer(selectedTeamId, player._id);
      await loadPlayers();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to delete player."
      );
    }
  };

  const handleStatusChange = async (
    player: Player,
    nextStatus: Player["registrationStatus"]
  ) => {
    if (!selectedTeamId) return;

    try {
      await updatePlayerStatus(
        selectedTeamId,
        player._id,
        nextStatus
      );
      await loadPlayers();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to update player status."
      );
    }
  };

  if (!selectedTeamId) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <Users className="mx-auto text-slate-400" size={36} />
        <h2 className="mt-3 font-bold text-slate-800">
          Select a team
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Choose a team before managing its players.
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
            Player Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Register, manage, and view your team players.
          </p>
        </div>

        <button
          onClick={() => setShowRegistration(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <UserPlus size={18} />
          Register Player
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Players on this page"
          value={players.length}
          icon={<Users size={21} />}
        />
        <StatCard
          label="Total matching players"
          value={total}
          icon={<Users size={21} />}
        />
        <StatCard
          label="Current page"
          value={`${page} / ${pages}`}
          icon={<RefreshCw size={21} />}
        />
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab("players")}
          className={`border-b-2 px-4 py-3 text-sm font-semibold ${
            activeTab === "players"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Users className="mr-2 inline" size={17} />
          Players
        </button>

        <button
          onClick={() => setActiveTab("transfers")}
          className={`border-b-2 px-4 py-3 text-sm font-semibold ${
            activeTab === "transfers"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <ArrowLeftRight className="mr-2 inline" size={17} />
          Transfers
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
          <button
            onClick={loadPlayers}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {activeTab === "players" ? (
        <PlayerList
          players={players}
          loading={loading}
          search={search}
          position={position}
          status={status}
          page={page}
          pages={pages}
          onSearch={setSearch}
          onPositionChange={setPosition}
          onStatusChange={setStatus}
          onPageChange={setPage}
          onView={setSelectedPlayer}
          onEdit={setEditingPlayer}
          onDelete={handleDelete}
          onStatusUpdate={handleStatusChange}
          onRefresh={loadPlayers}
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-8">
          <h2 className="font-bold text-slate-900">
            Player transfers
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Request player moves and review the status of transfer requests.
          </p>
          <Link
            to="/team/transfers"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <ArrowLeftRight size={17} />
            Open Transfer Page
          </Link>
        </div>
      )}

      {showRegistration && (
        <PlayerRegistration
          teamId={selectedTeamId}
          onClose={() => setShowRegistration(false)}
          onSuccess={async () => {
            setShowRegistration(false);
            setPage(1);
            await loadPlayers();
          }}
        />
      )}

      {selectedPlayer && (
        <PlayerDetails
          teamId={selectedTeamId}
          player={selectedPlayer}
          onClose={() => setSelectedPlayer(null)}
        />
      )}

      {editingPlayer && (
        <PlayerEdit
          teamId={selectedTeamId}
          player={editingPlayer}
          onClose={() => setEditingPlayer(null)}
          onSuccess={async () => {
            setEditingPlayer(null);
            await loadPlayers();
          }}
        />
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5">
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-2 text-2xl font-bold text-slate-900">
          {value}
        </p>
      </div>
      <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
        {icon}
      </div>
    </div>
  );
}
