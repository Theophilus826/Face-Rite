
import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import {
  updatePlayer,
  type Player,
} from "../services/playerService";

interface Props {
  teamId: string;
  player: Player;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PlayerEdit({
  teamId,
  player,
  onClose,
  onSuccess,
}: Props) {
  const [fullName, setFullName] = useState(player.fullName);
  const [phone, setPhone] = useState(player.phone || "");
  const [position, setPosition] =
    useState<Player["position"]>(player.position);
  const [dateOfBirth, setDateOfBirth] = useState(
    player.dateOfBirth ? player.dateOfBirth.slice(0, 10) : ""
  );
  const [jerseyNumber, setJerseyNumber] = useState(
    player.jerseyNumber?.toString() || ""
  );
  const [registrationNumber, setRegistrationNumber] = useState(
    player.registrationNumber || ""
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setFullName(player.fullName);
    setPhone(player.phone || "");
    setPosition(player.position);
    setDateOfBirth(player.dateOfBirth?.slice(0, 10) || "");
    setJerseyNumber(player.jerseyNumber?.toString() || "");
    setRegistrationNumber(player.registrationNumber || "");
  }, [player]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      await updatePlayer(teamId, player._id, {
        dateOfBirth: dateOfBirth || null,
        jerseyNumber: jerseyNumber ? Number(jerseyNumber) : null,
        position,
        registrationNumber: registrationNumber.trim() || undefined,
      });

      onSuccess();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to update player."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Edit player"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">
            Edit player
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Player name">
            <input
              value={fullName}
              disabled
              className="form-input bg-slate-50 text-slate-500"
            />
          </Field>

          <Field label="Phone number">
            <input
              value={phone}
              disabled
              className="form-input bg-slate-50 text-slate-500"
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Position">
              <select
                value={position}
                onChange={(e) =>
                  setPosition(e.target.value as Player["position"])
                }
                className="form-input"
              >
                <option value="goalkeeper">Goalkeeper</option>
                <option value="defender">Defender</option>
                <option value="midfielder">Midfielder</option>
                <option value="forward">Forward</option>
                <option value="utility">Utility</option>
              </select>
            </Field>

            <Field label="Jersey number">
              <input
                type="number"
                min="1"
                value={jerseyNumber}
                onChange={(e) => setJerseyNumber(e.target.value)}
                className="form-input"
              />
            </Field>

            <Field label="Date of birth">
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="form-input"
              />
            </Field>

            <Field label="Registration number">
              <input
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                className="form-input"
              />
            </Field>
          </div>

          <p className="text-xs text-slate-500">
            Player name and phone are read-only here because your current
            update API accepts registration fields, not user profile fields.
          </p>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving && <Loader2 size={17} className="animate-spin" />}
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700">
        {label}
      </span>
      {children}
    </label>
  );
}
