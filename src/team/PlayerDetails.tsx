
import { useEffect, useState } from "react";
import { X, Loader2, UserRound } from "lucide-react";
import {
  getPlayerById,
  type Player,
} from "../services/playerService";

interface Props {
  teamId: string;
  player: Player;
  onClose: () => void;
}

export default function PlayerDetails({
  teamId,
  player,
  onClose,
}: Props) {
  const [details, setDetails] = useState<Player>(player);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError("");

        const result = await getPlayerById(teamId, player._id);

        if (!cancelled) setDetails(result);
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
            err?.message ||
            "Unable to load player details."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [teamId, player._id]);

  const user =
    typeof details.user === "object" ? details.user : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Player details"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">
            Player profile
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-blue-600" size={28} />
          </div>
        ) : (
          <>
            {error && (
              <p role="alert" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                {error} Showing the available roster information instead.
              </p>
            )}

            <div className="mt-6 flex flex-col items-center rounded-2xl bg-slate-50 p-6">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-3xl font-bold text-blue-700">
                {details.photo || user?.avatar ? (
                  <img
                    src={details.photo || user?.avatar || ""}
                    alt={details.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserRound size={38} />
                )}
              </div>

              <h3 className="mt-4 text-xl font-bold text-slate-900">
                {details.fullName}
              </h3>
              <p className="mt-1 capitalize text-sm text-slate-500">
                {details.position}
              </p>
              <span className="mt-3 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold capitalize text-blue-700">
                {details.registrationStatus}
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Info label="Jersey number" value={details.jerseyNumber ?? "—"} />
              <Info label="Registration number" value={details.registrationNumber || "—"} />
              <Info label="Phone" value={details.phone || user?.phone || "—"} />
              <Info label="Email" value={user?.email || "—"} />
              <Info
                label="Date of birth"
                value={details.dateOfBirth
                  ? new Date(details.dateOfBirth).toLocaleDateString()
                  : "—"}
              />
              <Info
                label="Registered"
                value={details.createdAt
                  ? new Date(details.createdAt).toLocaleDateString()
                  : "—"}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-xl border border-slate-100 p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
        {value}
      </p>
    </div>
  );
}
