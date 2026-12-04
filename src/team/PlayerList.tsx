
import {
  Eye,
  Pencil,
  Trash2,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import type { Player } from "../services/playerService";

interface Props {
  players: Player[];
  loading: boolean;
  search: string;
  position: string;
  status: string;
  page: number;
  pages: number;
  onSearch: (value: string) => void;
  onPositionChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onPageChange: (value: number) => void;
  onView: (player: Player) => void;
  onEdit: (player: Player) => void;
  onDelete: (player: Player) => void;
  onStatusUpdate: (
    player: Player,
    status: Player["registrationStatus"]
  ) => void;
  onRefresh: () => void;
}

export default function PlayerList({
  players,
  loading,
  search,
  position,
  status,
  page,
  pages,
  onSearch,
  onPositionChange,
  onStatusChange,
  onPageChange,
  onView,
  onEdit,
  onDelete,
  onStatusUpdate,
  onRefresh,
}: Props) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-5 lg:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search players..."
            className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <select
          value={position}
          onChange={(e) => onPositionChange(e.target.value)}
          className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All positions</option>
          <option value="goalkeeper">Goalkeeper</option>
          <option value="defender">Defender</option>
          <option value="midfielder">Midfielder</option>
          <option value="forward">Forward</option>
          <option value="utility">Utility</option>
        </select>

        <select
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
          className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>

        <button
          onClick={onRefresh}
          disabled={loading}
          aria-label="Refresh players"
          className="rounded-xl border border-slate-200 px-4 py-3 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={loading ? "animate-spin" : ""}
          />
        </button>
      </div>

      {loading ? (
        <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-slate-500">
          <RefreshCw className="animate-spin text-blue-600" />
          Loading players...
        </div>
      ) : players.length === 0 ? (
        <div className="py-16 text-center">
          <Users size={38} className="mx-auto text-slate-300" />
          <h3 className="mt-3 font-semibold text-slate-800">
            No players found
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Try changing your search or filters, or register a player.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Player</th>
                  <th className="px-5 py-4">Jersey</th>
                  <th className="px-5 py-4">Position</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {players.map((player) => (
                  <tr key={player._id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-50 font-bold text-blue-600">
                          {player.photo ? (
                            <img
                              src={player.photo}
                              alt={player.fullName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            player.fullName?.charAt(0)?.toUpperCase() || "P"
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {player.fullName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {player.registrationNumber || player.phone || "No additional details"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-700">
                      {player.jerseyNumber ?? "—"}
                    </td>
                    <td className="px-5 py-4 capitalize text-slate-600">
                      {player.position}
                    </td>
                    <td className="px-5 py-4">
                      <select
                        value={player.registrationStatus}
                        onChange={(e) =>
                          onStatusUpdate(
                            player,
                            e.target.value as Player["registrationStatus"]
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs capitalize"
                        aria-label={`Change status for ${player.fullName}`}
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="suspended">Suspended</option>
                      </select>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <ActionButton
                          label="View player"
                          onClick={() => onView(player)}
                        >
                          <Eye size={17} />
                        </ActionButton>
                        <ActionButton
                          label="Edit player"
                          onClick={() => onEdit(player)}
                        >
                          <Pencil size={17} />
                        </ActionButton>
                        <ActionButton
                          label="Delete player"
                          onClick={() => onDelete(player)}
                          danger
                        >
                          <Trash2 size={17} />
                        </ActionButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 p-4">
            <p className="text-xs text-slate-500">
              Page {page} of {pages}
            </p>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={page >= pages}
                onClick={() => onPageChange(page + 1)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function ActionButton({
  children,
  label,
  onClick,
  danger = false,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`rounded-lg p-2 ${
        danger
          ? "text-red-600 hover:bg-red-50"
          : "text-slate-600 hover:bg-blue-50 hover:text-blue-600"
      }`}
    >
      {children}
    </button>
  );
}
