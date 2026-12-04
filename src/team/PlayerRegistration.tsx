
import { useEffect, useState } from "react";
import { Search, X, UserPlus, Loader2 } from "lucide-react";
import {
  searchRegisteredUsers,
  registerPlayer,
  type RegisteredUser,
  type Player,
} from "../services/playerService";

interface Props {
  teamId: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PlayerRegistration({
  teamId,
  onClose,
  onSuccess,
}: Props) {
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<RegisteredUser[]>([]);
  const [selectedUser, setSelectedUser] =
    useState<RegisteredUser | null>(null);

  const [position, setPosition] =
    useState<Player["position"]>("utility");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [jerseyNumber, setJerseyNumber] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");

  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (search.trim().length < 2) {
      setUsers([]);
      return;
    }

    let cancelled = false;

    const timer = window.setTimeout(async () => {
      try {
        setSearching(true);
        setError("");

        const result = await searchRegisteredUsers(
          teamId,
          search.trim()
        );

        if (!cancelled) setUsers(result);
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
            err?.message ||
            "Unable to search registered users."
          );
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [teamId, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedUser) {
      setError("Please select a registered user.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      await registerPlayer(teamId, {
        userId: selectedUser._id,
        position,
        dateOfBirth: dateOfBirth || null,
        jerseyNumber: jerseyNumber
          ? Number(jerseyNumber)
          : null,
        registrationNumber: registrationNumber.trim() || undefined,
      });

      onSuccess();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Player registration failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Register a player" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5">
        {!selectedUser ? (
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Search registered users
            </label>

            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email or phone..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
              />
            </div>

            {searching && (
              <p className="mt-3 text-sm text-slate-500">
                Searching users...
              </p>
            )}

            {users.length > 0 && (
              <div className="mt-3 max-h-52 overflow-y-auto rounded-xl border border-slate-200">
                {users.map((user) => (
                  <button
                    type="button"
                    key={user._id}
                    onClick={() => setSelectedUser(user)}
                    className="flex w-full items-center gap-3 border-b border-slate-100 p-3 text-left last:border-0 hover:bg-blue-50"
                  >
                    <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-blue-100 font-bold text-blue-700">
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        user.name.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {user.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {user.email || user.phone || "No contact details"}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {search.trim().length >= 2 &&
              !searching &&
              users.length === 0 && (
                <p className="mt-3 text-sm text-slate-500">
                  No matching registered users found.
                </p>
              )}
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 p-4">
            <div>
              <p className="text-xs text-blue-600">Selected user</p>
              <p className="font-semibold text-slate-900">
                {selectedUser.name}
              </p>
              <p className="text-xs text-slate-500">
                {selectedUser.email || selectedUser.phone}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedUser(null)}
              className="rounded-lg p-2 text-slate-500 hover:bg-white"
              aria-label="Change selected user"
            >
              <X size={18} />
            </button>
          </div>
        )}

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
              placeholder="e.g. 10"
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
              placeholder="Optional"
              className="form-input"
            />
          </Field>
        </div>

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
            disabled={!selectedUser || submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <UserPlus size={17} />
            )}
            {submitting ? "Registering..." : "Register player"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close dialog"
          >
            <X size={20} />
          </button>
        </div>
        {children}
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
