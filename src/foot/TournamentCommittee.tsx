
import axios from "axios";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  ButtonHTMLAttributes,
  ChangeEvent,
  FormEvent,
  MouseEvent,
  ReactNode,
} from "react";
import { Link, useParams } from "react-router-dom";

import {
  tournamentStaffService,
  type RoleValue,
  type TournamentStaff,
  type StaffUser as TournamentStaffUser,
  type AppointStaffData,
  type UpdateStaffData,
} from "../services/tournamentStaffService";

import {
  userService,
  type SearchUser,
} from "../services/userService";

/* =====================================================
   TYPES
===================================================== */

type CommitteeStatusFilter = "active" | "inactive" | "all";
type RoleFilter = RoleValue | "all";
type StaffModalMode = "appoint" | "edit";

type StaffMember = TournamentStaff;

interface UserDetails {
  name: string;
  email: string;
  id: string;
}

type StaffFormPayload = AppointStaffData;

type StaffUpdatePayload = UpdateStaffData;

interface ModalProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  size?: string;
}

interface FormFieldProps {
  label: string;
  hint?: string;
  children: ReactNode;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

interface StaffModalProps {
  mode: StaffModalMode;
  staff: StaffMember | null;
  onClose: () => void;
  onSubmit: (
    data: StaffFormPayload | StaffUpdatePayload
  ) => Promise<void>;
  saving: boolean;
  error: string;
}

interface StatCardProps {
  label: string;
  value: number;
  icon: string;
  color: "emerald" | "blue" | "amber";
}

interface AvatarProps {
  name: string;
}

interface StatusPillProps {
  active: boolean;
}

interface EmptyStateProps {
  hasFilters: boolean;
  onReset: () => void;
  onAppoint: () => void;
}

interface ApiErrorBody {
  message?: string;
  error?: string;
}

/* =====================================================
   CONSTANTS
===================================================== */

const ROLES: { value: RoleValue; label: string }[] = [
  { value: "chairman", label: "Chairman" },
  { value: "tournament_director", label: "Tournament Director" },
  { value: "general_secretary", label: "General Secretary" },
  { value: "technical_director", label: "Technical Director" },
  { value: "competition_coordinator", label: "Competition Coordinator" },
  { value: "head_of_referees", label: "Head of Referees" },
  { value: "head_of_discipline", label: "Head of Discipline" },
  { value: "finance_manager", label: "Finance Manager" },
  { value: "sponsorship_manager", label: "Sponsorship Manager" },
  { value: "logistics_manager", label: "Logistics Manager" },
  { value: "media_manager", label: "Media Manager" },
  { value: "security_coordinator", label: "Security Coordinator" },
  { value: "medical_coordinator", label: "Medical Coordinator" },
  { value: "protocol_officer", label: "Protocol Officer" },
  { value: "welfare_officer", label: "Welfare Officer" },
];

const PERMISSIONS: string[] = [
  "tournament.view",
  "tournament.update",
  "teams.view",
  "teams.manage",
  "teams.approve",
  "teams.reject",
  "players.view",
  "players.manage",
  "groups.view",
  "groups.manage",
  "fixtures.view",
  "fixtures.create",
  "fixtures.update",
  "fixtures.delete",
  "matches.view",
  "matches.manage",
  "matches.submit_result",
  "matches.approve_result",
  "standings.view",
  "standings.manage",
  "referees.view",
  "referees.manage",
  "discipline.view",
  "discipline.manage",
  "payments.view",
  "payments.verify",
  "payments.manage",
  "sponsorship.view",
  "sponsorship.manage",
  "media.manage",
  "logistics.manage",
  "security.manage",
  "medical.manage",
  "welfare.manage",
  "staff.view",
  "staff.manage",
  "reports.view",
  "reports.export",
];

/* =====================================================
   HELPERS
===================================================== */

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    return (
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      "Something went wrong. Please try again."
    );
  }

  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function getResponseData(response: unknown): TournamentStaff[] {
  const pending: unknown[] = [response];
  const visited = new Set<object>();

  for (let index = 0; index < pending.length; index += 1) {
    const candidate = pending[index];

    if (Array.isArray(candidate)) {
      return candidate as TournamentStaff[];
    }

    if (!candidate || typeof candidate !== "object") {
      continue;
    }

    if (visited.has(candidate)) {
      continue;
    }

    visited.add(candidate);

    const record = candidate as Record<string, unknown>;

    for (const key of ["staff", "results", "data"]) {
      if (key in record) {
        pending.push(record[key]);
      }
    }
  }

  throw new Error("Invalid committee response: staff list was not found.");
}

function getUserDetails(staff: StaffMember): UserDetails {
  const user = staff.user;

  if (user && typeof user === "object") {
    const populatedUser: TournamentStaffUser = user;

    return {
      name:
        populatedUser.fullName ||
        populatedUser.name ||
        [populatedUser.firstName, populatedUser.lastName]
          .filter(Boolean)
          .join(" ") ||
        populatedUser.email ||
        "Unnamed user",
      email: populatedUser.email || "",
      id: populatedUser._id || "",
    };
  }

  return {
    name: "User",
    email: "",
    id: typeof user === "string" ? user : "",
  };
}

function getSearchUserName(user: SearchUser): string {
  return (
    user.name ||
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    "Unnamed user"
  );
}

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U"
  );
}

function formatRole(role?: string): string {
  return (
    ROLES.find((item) => item.value === role)?.label ||
    role?.replaceAll("_", " ") ||
    "Committee Member"
  );
}

function formatDate(date?: string | Date): string {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }

  return parsed.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* =====================================================
   MODAL
===================================================== */

function Modal({
  title,
  subtitle,
  onClose,
  children,
  size = "max-w-xl",
}: ModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event: MouseEvent<HTMLDivElement>) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`flex max-h-[92vh] w-full ${size} flex-col overflow-hidden rounded-2xl bg-white shadow-2xl`}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {title}
            </h2>

            {subtitle && (
              <p className="mt-1 text-sm text-slate-500">
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5 sm:px-6">
          {children}
        </div>
      </div>
    </div>
  );
}

/* =====================================================
   FORM FIELD
===================================================== */

function FormField({
  label,
  hint,
  children,
}: FormFieldProps) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
      </label>

      {children}

      {hint && (
        <p className="mt-1 text-xs text-slate-400">
          {hint}
        </p>
      )}
    </div>
  );
}

/* =====================================================
   BUTTONS
===================================================== */

function PrimaryButton({
  children,
  loading = false,
  disabled = false,
  ...props
}: ButtonProps & { loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 ${props.className || ""}`}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
      )}

      {children}
    </button>
  );
}

function SecondaryButton({
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 ${props.className || ""}`}
    >
      {children}
    </button>
  );
}

/* =====================================================
   STAFF MODAL
===================================================== */

function StaffModal({
  mode,
  staff,
  onClose,
  onSubmit,
  saving,
  error,
}: StaffModalProps) {
  const [userId, setUserId] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [userSearchError, setUserSearchError] = useState("");

  const [role, setRole] = useState<RoleValue>(ROLES[0].value);
  const [permissions, setPermissions] = useState<string[]>([]);

  /* INITIALIZE FORM */
  useEffect(() => {
    if (mode === "edit" && staff) {
      setRole(staff.role);
      setPermissions(staff.permissions || []);
    }

    if (mode === "appoint") {
      setRole(ROLES[0].value);
      setPermissions([]);
    }
  }, [mode, staff]);

  /* SEARCH USERS */
  useEffect(() => {
    if (mode !== "appoint" || userId) {
      setSearchResults([]);
      setSearchingUsers(false);
      return;
    }

    const query = userSearch.trim();

    if (!query) {
      setSearchResults([]);
      setUserSearchError("");
      setSearchingUsers(false);
      return;
    }

    let active = true;

    const timer = window.setTimeout(async () => {
      setSearchingUsers(true);
      setUserSearchError("");

      try {
        const users = await userService.searchRegisteredUsers(query);

        if (active) {
          setSearchResults(users);
        }
      } catch (error) {
        if (active) {
          setSearchResults([]);
          setUserSearchError(getErrorMessage(error));
        }
      } finally {
        if (active) {
          setSearchingUsers(false);
        }
      }
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [userSearch, mode, userId]);

  const togglePermission = (permission: string) => {
    setPermissions((current) =>
      current.includes(permission)
        ? current.filter((item) => item !== permission)
        : [...current, permission]
    );
  };

  const selectUser = (user: SearchUser) => {
    setUserId(user._id);

    const name = getSearchUserName(user);

    setUserSearch(
      user.email ? `${name} (${user.email})` : name
    );

    setSearchResults([]);
    setUserSearchError("");
    setSearchingUsers(false);
  };

  const clearSelectedUser = () => {
    setUserId("");
    setUserSearch("");
    setSearchResults([]);
    setUserSearchError("");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;

    if (mode === "appoint") {
      if (!userId) {
        setUserSearchError("Please select a registered user.");
        return;
      }

      await onSubmit({
        userId,
        role,
      });

      return;
    }

    await onSubmit({
      role,
      permissions,
    });
  };

  return (
    <Modal
      title={
        mode === "appoint"
          ? "Appoint committee member"
          : "Edit committee member"
      }
      subtitle={
        mode === "appoint"
          ? "Search for a registered user and assign an official tournament role."
          : "Update this member's role and access permissions."
      }
      onClose={onClose}
      size="max-w-2xl"
    >
      <form onSubmit={submit} className="space-y-5">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* USER SEARCH */}
        {mode === "appoint" && (
          <FormField
            label="Search registered users"
            hint="Enter a name or email to search."
          >
            <div className="relative">
              <input
                value={userSearch}
                onChange={(event: ChangeEvent<HTMLInputElement>) => {
                  setUserSearch(event.target.value);
                  setUserId("");
                  setUserSearchError("");
                }}
                placeholder="Search name or email..."
                autoComplete="off"
                required={!userId}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              />

              {searchingUsers && (
                <span className="absolute right-3 top-3 text-xs text-slate-400">
                  Searching...
                </span>
              )}
            </div>

            {userSearchError && (
              <p className="mt-2 text-xs text-red-600">
                {userSearchError}
              </p>
            )}

            {userSearch.trim().length >= 2 &&
              !searchingUsers &&
              !userSearchError &&
              searchResults.length === 0 &&
              !userId && (
                <p className="mt-2 text-xs text-slate-500">
                  No users found. Try another name or email.
                </p>
              )}

            {/* SEARCH RESULTS */}
            {searchResults.length > 0 && !userId && (
              <div className="mt-2 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                {searchResults.map((user) => {
                  const name = getSearchUserName(user);

                  return (
                    <button
                      key={user._id}
                      type="button"
                      onClick={() => selectUser(user)}
                      className="flex w-full items-center gap-3 border-b border-slate-100 px-3 py-3 text-left transition last:border-0 hover:bg-emerald-50"
                    >
                      <Avatar name={name} />

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-800">
                          {name}
                        </span>

                        <span className="block truncate text-xs text-slate-500">
                          {user.email || "No email available"}
                        </span>
                      </span>

                      <span className="text-xs font-semibold text-emerald-600">
                        Select
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* SELECTED USER */}
            {userId && (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    ✓
                  </span>

                  <div className="min-w-0">
                    <p className="text-xs font-bold text-emerald-700">
                      User selected
                    </p>

                    <p className="truncate text-xs text-emerald-600">
                      {userSearch}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={clearSelectedUser}
                  className="shrink-0 text-xs font-bold text-red-600 hover:text-red-700"
                >
                  Change
                </button>
              </div>
            )}
          </FormField>
        )}

        {/* ROLE */}
        <FormField label="Committee position">
          <select
            value={role}
            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
              setRole(event.target.value as RoleValue)
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
          >
            {ROLES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </FormField>

        {/* PERMISSIONS */}
        {mode === "edit" && (
          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Access permissions
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Select the permissions this member should have.
                </p>
              </div>

              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                {permissions.length} selected
              </span>
            </div>

            <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-slate-200 p-3 sm:grid-cols-2">
              {PERMISSIONS.map((permission) => (
                <label
                  key={permission}
                  className="flex cursor-pointer items-center gap-2 rounded-lg p-2 text-xs text-slate-600 transition hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={permissions.includes(permission)}
                    onChange={() => togglePermission(permission)}
                    className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                  />

                  <span className="break-all">
                    {permission}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* ACTIONS */}
        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
          <SecondaryButton
            type="button"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </SecondaryButton>

          <PrimaryButton
            type="submit"
            loading={saving}
            disabled={mode === "appoint" && !userId}
          >
            {mode === "appoint"
              ? "Appoint member"
              : "Save changes"}
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}

/* =====================================================
   MAIN COMMITTEE PAGE
===================================================== */

export default function TournamentCommittee() {
  const { id: tournamentId } = useParams<{ id: string }>();

  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);

  const [pageError, setPageError] = useState("");
  const [actionError, setActionError] = useState("");

  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] =
    useState<CommitteeStatusFilter>("active");

  const [roleFilter, setRoleFilter] =
    useState<RoleFilter>("all");

  const [modalMode, setModalMode] =
    useState<StaffModalMode | null>(null);

  const [selectedStaff, setSelectedStaff] =
    useState<StaffMember | null>(null);

  /* LOAD COMMITTEE */
  const loadStaff = useCallback(async () => {
    if (!tournamentId) {
      setPageError("Tournament ID is missing from the URL.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setPageError("");

    try {
      const response =
        await tournamentStaffService.getAll(tournamentId);

      setStaff(getResponseData(response.data));
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [tournamentId]);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  /* STATS */
  const activeStaff = useMemo(
    () => staff.filter((member) => member.isActive),
    [staff]
  );

  const inactiveStaff = useMemo(
    () => staff.filter((member) => !member.isActive),
    [staff]
  );

  /* FILTER COMMITTEE */
  const filteredStaff = useMemo(() => {
    return staff.filter((member) => {
      const user = getUserDetails(member);
      const query = search.toLowerCase().trim();

      const matchesSearch =
        !query ||
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.id.toLowerCase().includes(query) ||
        formatRole(member.role).toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && member.isActive) ||
        (statusFilter === "inactive" && !member.isActive);

      const matchesRole =
        roleFilter === "all" || member.role === roleFilter;

      return matchesSearch && matchesStatus && matchesRole;
    });
  }, [staff, search, statusFilter, roleFilter]);

  /* MODAL CONTROLS */
  const openAppointModal = () => {
    setActionError("");
    setSelectedStaff(null);
    setModalMode("appoint");
  };

  const openEditModal = (member: StaffMember) => {
    setActionError("");
    setSelectedStaff(member);
    setModalMode("edit");
  };

  const closeModal = () => {
    if (saving) return;

    setModalMode(null);
    setSelectedStaff(null);
    setActionError("");
  };

  /* APPOINT MEMBER */
  const handleAppoint = async (
    data: StaffFormPayload | StaffUpdatePayload
  ) => {
    if (!tournamentId) {
      setActionError("Tournament ID is missing.");
      return;
    }

    if (!("userId" in data)) {
      setActionError("Please select a registered user.");
      return;
    }

    setSaving(true);
    setActionError("");

    try {
      await tournamentStaffService.appoint(
        tournamentId,
        data
      );

      setModalMode(null);
      setSelectedStaff(null);

      await loadStaff();
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  /* UPDATE MEMBER */
  const handleUpdate = async (
    data: StaffFormPayload | StaffUpdatePayload
  ) => {
    if (!tournamentId) {
      setActionError("Tournament ID is missing.");
      return;
    }

    if (!selectedStaff?._id) {
      setActionError("Committee member could not be identified.");
      return;
    }

    if (!("permissions" in data)) {
      setActionError("Invalid update information.");
      return;
    }

    setSaving(true);
    setActionError("");

    try {
      await tournamentStaffService.update(
        tournamentId,
        selectedStaff._id,
        data
      );

      setModalMode(null);
      setSelectedStaff(null);

      await loadStaff();
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  /* DEACTIVATE MEMBER */
  const handleDeactivate = async (member: StaffMember) => {
    if (!tournamentId) {
      setPageError("Tournament ID is missing.");
      return;
    }

    const user = getUserDetails(member);

    const confirmed = window.confirm(
      `Deactivate ${user.name} from the tournament committee?`
    );

    if (!confirmed) return;

    setPageError("");

    try {
      await tournamentStaffService.deactivate(
        tournamentId,
        member._id
      );

      await loadStaff();
    } catch (error) {
      setPageError(getErrorMessage(error));
    }
  };

  /* REACTIVATE MEMBER */
  const handleReactivate = async (member: StaffMember) => {
    if (!tournamentId) {
      setPageError("Tournament ID is missing.");
      return;
    }

    const user = getUserDetails(member);

    const confirmed = window.confirm(
      `Reactivate ${user.name} as a committee member?`
    );

    if (!confirmed) return;

    setPageError("");

    try {
      await tournamentStaffService.reactivate(
        tournamentId,
        member._id
      );

      await loadStaff();
    } catch (error) {
      setPageError(getErrorMessage(error));
    }
  };

  /* RESET FILTERS */
  const resetFilters = () => {
    setSearch("");
    setRoleFilter("all");
    setStatusFilter("active");
  };

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">

        {/* BREADCRUMB */}
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <Link
            to="/director/tournaments"
            className="transition hover:text-emerald-700"
          >
            Tournaments
          </Link>

          <span>/</span>

          <span className="font-medium text-slate-700">
            Committee
          </span>
        </div>

        {/* HEADER */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              TOURNAMENT MANAGEMENT
            </div>

            <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Tournament Committee
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-slate-500 sm:text-base">
              Manage officials, assign responsibilities and control access to tournament operations.
            </p>
          </div>

          <PrimaryButton
            type="button"
            onClick={openAppointModal}
          >
            <span className="text-lg leading-none">+</span>
            Appoint member
          </PrimaryButton>
        </div>

        {/* PAGE ERROR */}
        {pageError && (
          <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-red-700">
              {pageError}
            </p>

            <button
              type="button"
              onClick={() => void loadStaff()}
              className="text-sm font-bold text-red-700 underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* STATS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Total committee members"
            value={staff.length}
            icon="♙"
            color="emerald"
          />

          <StatCard
            label="Active members"
            value={activeStaff.length}
            icon="✓"
            color="blue"
          />

          <StatCard
            label="Inactive members"
            value={inactiveStaff.length}
            icon="◷"
            color="amber"
          />
        </div>

        {/* COMMITTEE LIST */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* LIST HEADER */}
          <div className="border-b border-slate-100 p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-bold text-slate-900">
                  Committee members
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  View and manage appointed tournament officials.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  value={search}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search members..."
                  className="min-w-0 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                />

                <select
                  value={statusFilter}
                  onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                    setStatusFilter(
                      event.target.value as CommitteeStatusFilter
                    )
                  }
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                >
                  <option value="active">Active members</option>
                  <option value="inactive">Inactive members</option>
                  <option value="all">All members</option>
                </select>

                <select
                  value={roleFilter}
                  onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                    setRoleFilter(event.target.value as RoleFilter)
                  }
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                >
                  <option value="all">All positions</option>

                  {ROLES.map((role) => (
                    <option
                      key={role.value}
                      value={role.value}
                    >
                      {role.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* LOADING */}
          {loading ? (
            <LoadingState />
          ) : filteredStaff.length === 0 ? (
            <EmptyState
              hasFilters={Boolean(
                search ||
                roleFilter !== "all" ||
                statusFilter !== "active"
              )}
              onReset={resetFilters}
              onAppoint={openAppointModal}
            />
          ) : (
            <>
              {/* DESKTOP TABLE */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-bold">Member</th>
                      <th className="px-5 py-4 font-bold">Position</th>
                      <th className="px-5 py-4 font-bold">Permissions</th>
                      <th className="px-5 py-4 font-bold">Appointed</th>
                      <th className="px-5 py-4 font-bold">Status</th>
                      <th className="px-5 py-4 text-right font-bold">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredStaff.map((member) => {
                      const user = getUserDetails(member);
                      const active = member.isActive;

                      return (
                        <tr
                          key={member._id}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <Avatar name={user.name} />

                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-slate-800">
                                  {user.name}
                                </p>

                                <p className="truncate text-xs text-slate-500">
                                  {user.email || user.id || "No user details"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <span className="text-sm font-semibold text-slate-700">
                              {formatRole(member.role)}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                              {member.permissions?.length || 0} permissions
                            </span>
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-500">
                            {formatDate(
                              member.assignedAt || member.createdAt
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <StatusPill active={active} />
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openEditModal(member)}
                                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                              >
                                Edit
                              </button>

                              {active ? (
                                <button
                                  type="button"
                                  onClick={() => void handleDeactivate(member)}
                                  className="rounded-lg border border-red-100 px-3 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-50"
                                >
                                  Deactivate
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => void handleReactivate(member)}
                                  className="rounded-lg border border-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50"
                                >
                                  Reactivate
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE CARDS */}
              <div className="space-y-3 p-3 md:hidden">
                {filteredStaff.map((member) => {
                  const user = getUserDetails(member);
                  const active = member.isActive;

                  return (
                    <div
                      key={member._id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar name={user.name} />

                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">
                              {user.name}
                            </p>

                            <p className="truncate text-xs text-slate-500">
                              {user.email || user.id || "No user details"}
                            </p>
                          </div>
                        </div>

                        <StatusPill active={active} />
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                        <div>
                          <p className="text-xs text-slate-400">
                            Position
                          </p>

                          <p className="mt-1 text-sm font-semibold text-slate-700">
                            {formatRole(member.role)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-400">
                            Permissions
                          </p>

                          <p className="mt-1 text-sm font-semibold text-slate-700">
                            {member.permissions?.length || 0} assigned
                          </p>
                        </div>

                        <div className="col-span-2">
                          <p className="text-xs text-slate-400">
                            Appointed
                          </p>

                          <p className="mt-1 text-sm text-slate-700">
                            {formatDate(
                              member.assignedAt || member.createdAt
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                        <SecondaryButton
                          type="button"
                          className="flex-1"
                          onClick={() => openEditModal(member)}
                        >
                          Edit member
                        </SecondaryButton>

                        {active ? (
                          <button
                            type="button"
                            onClick={() => void handleDeactivate(member)}
                            className="flex-1 rounded-xl border border-red-100 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleReactivate(member)}
                            className="flex-1 rounded-xl border border-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
                          >
                            Reactivate
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* FOOTER */}
          {!loading && filteredStaff.length > 0 && (
            <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              Showing {filteredStaff.length} of {staff.length} committee members
            </div>
          )}
        </section>
      </div>

      {/* STAFF MODAL */}
      {modalMode && (
        <StaffModal
          key={`${modalMode}-${selectedStaff?._id || "new"}`}
          mode={modalMode}
          staff={selectedStaff}
          onClose={closeModal}
          onSubmit={
            modalMode === "appoint"
              ? handleAppoint
              : handleUpdate
          }
          saving={saving}
          error={actionError}
        />
      )}
    </div>
  );
}

/* =====================================================
   STAT CARD
===================================================== */

function StatCard({
  label,
  value,
  icon,
  color,
}: StatCardProps) {
  const colors = {
    emerald: "bg-emerald-50 text-emerald-700",
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">
          {label}
        </p>

        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold ${colors[color]}`}
        >
          {icon}
        </span>
      </div>

      <p className="mt-3 text-3xl font-black tracking-tight text-slate-900">
        {value}
      </p>
    </div>
  );
}

/* =====================================================
   AVATAR
===================================================== */

function Avatar({ name }: AvatarProps) {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-black text-emerald-700">
      {getInitials(name)}
    </div>
  );
}

/* =====================================================
   STATUS PILL
===================================================== */

function StatusPill({ active }: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "bg-slate-100 text-slate-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-slate-400"
        }`}
      />

      {active ? "Active" : "Inactive"}
    </span>
  );
}

/* =====================================================
   LOADING STATE
===================================================== */

function LoadingState() {
  return (
    <div className="space-y-4 p-5">
      {[1, 2, 3, 4].map((item) => (
        <div
          key={item}
          className="flex animate-pulse items-center gap-4"
        >
          <div className="h-10 w-10 rounded-full bg-slate-100" />

          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 rounded bg-slate-100" />
            <div className="h-3 w-1/4 rounded bg-slate-100" />
          </div>

          <div className="hidden h-7 w-20 rounded bg-slate-100 sm:block" />
        </div>
      ))}
    </div>
  );
}

/* =====================================================
   EMPTY STATE
===================================================== */

function EmptyState({
  hasFilters,
  onReset,
  onAppoint,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-5 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-700">
        ♙
      </div>

      <h3 className="mt-4 font-bold text-slate-900">
        {hasFilters
          ? "No matching committee members"
          : "No committee members yet"}
      </h3>

      <p className="mt-2 max-w-sm text-sm text-slate-500">
        {hasFilters
          ? "Try changing your search or filters."
          : "Start building your tournament team by appointing your first committee member."}
      </p>

      {hasFilters ? (
        <SecondaryButton
          type="button"
          onClick={onReset}
          className="mt-5"
        >
          Clear filters
        </SecondaryButton>
      ) : (
        <PrimaryButton
          type="button"
          onClick={onAppoint}
          className="mt-5"
        >
          + Appoint first member
        </PrimaryButton>
      )}
    </div>
  );
}
