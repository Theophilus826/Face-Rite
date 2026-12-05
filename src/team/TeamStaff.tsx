import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import {
  RefreshCw,
  Search,
  ShieldCheck,
  UserCog,
  UserPlus,
  X,
} from "lucide-react";

import { useTeam } from "./TeamContext";
import {
  teamStaffService,
  type TeamStaff,
  type TeamStaffRole,
} from "../services/teamStaffService";

const ROLES: Array<{ value: TeamStaffRole; label: string }> = [
  { value: "team_manager", label: "Team Manager" },
  { value: "head_coach", label: "Head Coach" },
  { value: "assistant_coach", label: "Assistant Coach" },
  { value: "goalkeeper_coach", label: "Goalkeeper Coach" },
  { value: "fitness_coach", label: "Fitness Coach" },
  { value: "team_secretary", label: "Team Secretary" },
  { value: "medical_officer", label: "Medical Officer" },
  { value: "physiotherapist", label: "Physiotherapist" },
  { value: "kit_manager", label: "Kit Manager" },
  { value: "team_analyst", label: "Team Analyst" },
  { value: "other_staff", label: "Other Staff" },
];

const roleLabel = (role: TeamStaffRole) =>
  ROLES.find((item) => item.value === role)?.label ||
  role.replaceAll("_", " ");

const getUserName = (staff: TeamStaff) =>
  typeof staff.user === "string"
    ? "Unknown user"
    : staff.user.name || "Unknown user";

const getUserEmail = (staff: TeamStaff) =>
  typeof staff.user === "string"
    ? ""
    : staff.user.email || "";

export default function TeamStaffPage() {
  const { selectedTeamId, selectedTeam } = useTeam();
  const [staff, setStaff] = useState<TeamStaff[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [userQuery, setUserQuery] = useState("");
  const [userResults, setUserResults] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [selectedRole, setSelectedRole] =
    useState<TeamStaffRole>("head_coach");

  const loadStaff = useCallback(async () => {
    if (!selectedTeamId) {
      setStaff([]);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const params: {
        role?: string;
        status?: string;
        limit: number;
      } = { limit: 100 };
      if (roleFilter !== "all") params.role = roleFilter;
      if (statusFilter !== "all") params.status = statusFilter;

      const result = await teamStaffService.getStaff(
        selectedTeamId,
        params
      );
      setStaff(Array.isArray(result.data) ? result.data : []);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load team staff."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedTeamId, roleFilter, statusFilter]);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  useEffect(() => {
    if (!showModal || userQuery.trim().length < 2) {
      setUserResults([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        setUserResults(
          await teamStaffService.searchUsers(userQuery.trim())
        );
      } catch {
        setUserResults([]);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [showModal, userQuery]);

  const appointStaff = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedTeamId || !selectedUser?._id) {
      setError("Select a user to appoint.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");
      await teamStaffService.appoint(selectedTeamId, {
        userId: selectedUser._id,
        role: selectedRole,
      });
      setSuccess("Staff invitation sent successfully.");
      setShowModal(false);
      setSelectedUser(null);
      setUserQuery("");
      await loadStaff();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to appoint staff."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const updateRole = async (
    staffMember: TeamStaff,
    role: TeamStaffRole
  ) => {
    if (!selectedTeamId) return;

    try {
      setSubmitting(true);
      setError("");
      await teamStaffService.update(
        selectedTeamId,
        staffMember._id,
        role
      );
      setSuccess("Staff role updated successfully.");
      await loadStaff();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to update staff role."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (staffMember: TeamStaff) => {
    if (!selectedTeamId) return;

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");
      if (staffMember.isActive) {
        await teamStaffService.deactivate(
          selectedTeamId,
          staffMember._id
        );
        setSuccess("Staff member deactivated.");
      } else {
        await teamStaffService.reactivate(
          selectedTeamId,
          staffMember._id
        );
        setSuccess("Staff member reactivated.");
      }
      await loadStaff();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to update staff status."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const visibleStaff = staff.filter((staffMember) => {
    const query = search.trim().toLowerCase();
    return (
      !query ||
      [
        getUserName(staffMember),
        getUserEmail(staffMember),
        roleLabel(staffMember.role),
      ].some((value) => value.toLowerCase().includes(query))
    );
  });

  if (!selectedTeamId) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <UserCog className="mx-auto text-slate-400" size={36} />
        <h2 className="mt-3 font-bold text-slate-800">
          Select a team
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Choose a team before managing staff.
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
            Team Staff
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage appointments and responsibilities for{" "}
            {selectedTeam?.name || "your team"}.
          </p>
        </div>
        <button
          onClick={() => {
            setError("");
            setSuccess("");
            setShowModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <UserPlus size={18} />
          Appoint Staff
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

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px_44px]">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search staff..."
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-3 text-sm"
          >
            <option value="all">All roles</option>
            {ROLES.map((role) => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-3 text-sm"
          >
            <option value="all">All statuses</option>
            <option value="accepted">Accepted</option>
            <option value="pending">Pending</option>
            <option value="declined">Declined</option>
          </select>
          <button
            onClick={() => void loadStaff()}
            disabled={loading}
            aria-label="Refresh staff"
            className="flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-72 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
          <RefreshCw className="mr-2 animate-spin text-blue-600" size={18} />
          Loading staff...
        </div>
      ) : visibleStaff.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <ShieldCheck className="mx-auto text-slate-300" size={38} />
          <h3 className="mt-3 font-semibold text-slate-800">
            No staff appointments found
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Appoint a user to build your team staff.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleStaff.map((staffMember) => (
            <article
              key={staffMember._id}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-50 text-lg font-bold text-blue-600">
                  {typeof staffMember.user !== "string" &&
                  staffMember.user.avatar ? (
                    <img
                      src={staffMember.user.avatar}
                      alt={getUserName(staffMember)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getUserName(staffMember).charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-bold text-slate-900">
                    {getUserName(staffMember)}
                  </h3>
                  <p className="truncate text-xs text-slate-500">
                    {getUserEmail(staffMember) || "No email"}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <label className="block text-xs font-semibold text-slate-500">
                  Role
                  <select
                    value={staffMember.role}
                    disabled={
                      submitting ||
                      staffMember.status !== "accepted"
                    }
                    onChange={(event) =>
                      void updateRole(
                        staffMember,
                        event.target.value as TeamStaffRole
                      )
                    }
                    className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800 disabled:bg-slate-50"
                  >
                    {ROLES.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                      staffMember.status === "accepted"
                        ? "bg-emerald-100 text-emerald-700"
                        : staffMember.status === "pending"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {staffMember.status}
                  </span>
                  {staffMember.status === "accepted" && (
                    <button
                      onClick={() => void toggleActive(staffMember)}
                      disabled={submitting}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
                        staffMember.isActive
                          ? "border-red-200 text-red-600 hover:bg-red-50"
                          : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                      }`}
                    >
                      {staffMember.isActive
                        ? "Deactivate"
                        : "Reactivate"}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={appointStaff}
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  New appointment
                </p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">
                  Appoint team staff
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </div>
              )}
              <label className="block text-sm font-semibold text-slate-700">
                Search registered user
                <div className="relative mt-2">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={userQuery}
                    onChange={(event) =>
                      setUserQuery(event.target.value)
                    }
                    placeholder="Name, email or phone"
                    className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 font-normal outline-none focus:border-blue-500"
                  />
                </div>
              </label>

              {userResults.length > 0 && (
                <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200">
                  {userResults.map((user) => (
                    <button
                      type="button"
                      key={user._id}
                      onClick={() => {
                        setSelectedUser(user);
                        setUserQuery(user.name || user.email || "");
                        setUserResults([]);
                      }}
                      className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm hover:bg-slate-50 ${
                        selectedUser?._id === user._id
                          ? "bg-blue-50"
                          : ""
                      }`}
                    >
                      <span>
                        <span className="block font-semibold text-slate-900">
                          {user.name}
                        </span>
                        <span className="text-xs text-slate-500">
                          {user.email || user.phone || ""}
                        </span>
                      </span>
                      {selectedUser?._id === user._id && (
                        <ShieldCheck
                          size={18}
                          className="text-blue-600"
                        />
                      )}
                    </button>
                  ))}
                </div>
              )}

              {selectedUser && (
                <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">
                  Selected: <strong>{selectedUser.name}</strong>
                </div>
              )}

              <label className="block text-sm font-semibold text-slate-700">
                Staff role
                <select
                  value={selectedRole}
                  onChange={(event) =>
                    setSelectedRole(
                      event.target.value as TeamStaffRole
                    )
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
                >
                  {ROLES.map((role) => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !selectedUser}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Appointing..." : "Send Appointment"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
