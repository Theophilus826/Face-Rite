
import { useEffect, useState } from "react";
import {
  Search,
  Plus,
  Users,
  Crown,
  Pencil,
  Trash2,
  X,
  Loader2,
  UserRound,
  BadgeCheck,
} from "lucide-react";

import {
  userService,
  type SearchUser,
} from "../services/userService";

export type CommitteeRole =
  | "chairman"
  | "vice_chairman"
  | "general_secretary"
  | "assistant_secretary"
  | "treasurer"
  | "committee_member";

export interface CommitteeMember {
  _id: string;
  userId: string;
  name: string;
  email: string;
  avatar?: string;
  role: CommitteeRole;
  status: "pending" | "active" | "suspended";
}

interface CommitteeProps {
  members?: CommitteeMember[];
  loading?: boolean;
  onSave: (
    member: Omit<CommitteeMember, "_id">,
    memberId?: string
  ) => Promise<void>;
  onRemove: (memberId: string) => Promise<void>;
}

const committeeRoles: {
  value: CommitteeRole;
  label: string;
}[] = [
  { value: "chairman", label: "Chairman" },
  { value: "vice_chairman", label: "Vice Chairman" },
  { value: "general_secretary", label: "General Secretary" },
  { value: "assistant_secretary", label: "Assistant Secretary" },
  { value: "treasurer", label: "Treasurer" },
  { value: "committee_member", label: "Committee Member" },
];

const initialForm = {
  userId: "",
  name: "",
  email: "",
  avatar: "",
  role: "committee_member" as CommitteeRole,
  status: "pending" as CommitteeMember["status"],
};

export default function Committee({
  members = [],
  loading = false,
  onSave,
  onRemove,
}: CommitteeProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState(initialForm);

  const [userSearch, setUserSearch] = useState("");
  const [users, setUsers] = useState<SearchUser[]>([]);
  const [selectedUser, setSelectedUser] =
    useState<SearchUser | null>(null);

  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const search = userSearch.trim();

    if (search.length < 2 || selectedUser || editingId) {
      setUsers([]);
      setSearching(false);
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        setSearching(true);

        const response = await userService.searchUsers(search);

        const results =
          response.data?.data ??
          response.data?.users ??
          response.data;

        if (!cancelled) {
          setUsers(Array.isArray(results) ? results : []);
        }
      } catch {
        if (!cancelled) {
          setUsers([]);
          setError("Unable to search users.");
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [userSearch, selectedUser, editingId]);

  const filteredMembers = members.filter((member) => {
    const matchesSearch =
      `${member.name} ${member.email} ${member.role}`
        .toLowerCase()
        .includes(query.toLowerCase());

    const matchesFilter =
      filter === "all" || member.status === filter;

    return matchesSearch && matchesFilter;
  });

  const activeCount = members.filter(
    (member) => member.status === "active"
  ).length;

  const pendingCount = members.filter(
    (member) => member.status === "pending"
  ).length;

  function openAdd() {
    setEditingId(null);
    setForm(initialForm);
    setSelectedUser(null);
    setUserSearch("");
    setUsers([]);
    setError("");
    setShowModal(true);
  }

  function openEdit(member: CommitteeMember) {
    setEditingId(member._id);
    setSelectedUser(null);
    setUserSearch("");
    setUsers([]);
    setError("");

    setForm({
      userId: member.userId,
      name: member.name,
      email: member.email,
      avatar: member.avatar || "",
      role: member.role,
      status: member.status,
    });

    setShowModal(true);
  }

  function closeModal() {
    if (saving) return;

    setShowModal(false);
    setEditingId(null);
    setForm(initialForm);
    setSelectedUser(null);
    setUserSearch("");
    setUsers([]);
    setError("");
  }

  function chooseUser(user: SearchUser) {
    const name =
      `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
      user.name ||
      "Unnamed user";

    setSelectedUser(user);

    setForm((previous) => ({
      ...previous,
      userId: user._id,
      name,
      email: user.email || "",
      avatar: user.avatar || "",
    }));

    setUserSearch("");
    setUsers([]);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!form.userId || !form.name || !form.email) {
      setError("Please select an existing user.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await onSave(form, editingId || undefined);

      closeModal();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save committee appointment."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(id: string) {
    if (!window.confirm("Remove this committee appointment?")) return;

    try {
      await onRemove(id);
    } catch {
      alert("Unable to remove committee member.");
    }
  }

  function roleLabel(role: CommitteeRole) {
    return committeeRoles.find((item) => item.value === role)?.label
      || role;
  }

  return (
    <div className="space-y-7">
      {/* Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-extrabold tracking-[.2em] text-green-700">
            GOVERNANCE & LEADERSHIP
          </p>

          <h1 className="mt-2 font-[Manrope] text-3xl font-extrabold text-[#14261b]">
            Committee Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage tournament leadership, appointments and committee members.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1c5634] px-4 py-3 text-sm font-bold text-white hover:bg-[#123e25]"
        >
          <Plus size={17} />
          Add committee member
        </button>
      </div>

      {/* Summary */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            label: "Total appointments",
            value: members.length,
            icon: Users,
          },
          {
            label: "Active members",
            value: activeCount,
            icon: BadgeCheck,
          },
          {
            label: "Pending appointments",
            value: pendingCount,
            icon: Crown,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                {item.label}
                <Icon size={19} className="text-green-700" />
              </div>

              <p className="mt-3 font-[Manrope] text-3xl font-extrabold text-slate-900">
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Committee list */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-[Manrope] text-lg font-extrabold text-slate-900">
              Committee members
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              View and manage appointed committee members.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search members..."
                className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-green-600 sm:w-52"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-green-600"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-green-700" />
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="py-16 text-center">
            <Users size={35} className="mx-auto text-slate-300" />
            <p className="mt-3 text-sm font-bold text-slate-700">
              No committee members found
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Add an existing user to begin building your committee.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredMembers.map((member) => (
              <div
                key={member._id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {member.avatar ? (
                    <img
                      src={member.avatar}
                      alt=""
                      className="h-11 w-11 rounded-full object-cover"
                    />
                  ) : (
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-green-50 text-green-800">
                      <UserRound size={19} />
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-slate-900">
                      {member.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {member.email}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:min-w-64 sm:justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      {roleLabel(member.role)}
                    </p>

                    <span
                      className={`mt-1 inline-flex rounded-full px-2 py-1 text-[10px] font-bold ${
                        member.status === "active"
                          ? "bg-green-50 text-green-700"
                          : member.status === "pending"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-red-50 text-red-700"
                      }`}
                    >
                      {member.status}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(member)}
                      title="Edit appointment"
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-green-300 hover:text-green-800"
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemove(member._id)}
                      title="Remove appointment"
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-300 hover:text-red-600"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / edit modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/40 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="my-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-[Manrope] text-xl font-extrabold text-slate-900">
                  {editingId ? "Edit appointment" : "Add committee member"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Select an existing user and assign a position.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {!editingId && (
                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Search registered user
                  </label>

                  <div className="relative mt-2">
                    <Search
                      size={16}
                      className="absolute left-3 top-3.5 text-slate-400"
                    />

                    <input
                      value={userSearch}
                      onChange={(e) => {
                        setUserSearch(e.target.value);
                        setSelectedUser(null);
                        setForm((previous) => ({
                          ...previous,
                          userId: "",
                          name: "",
                          email: "",
                          avatar: "",
                        }));
                        setError("");
                      }}
                      placeholder="Search name or email..."
                      autoComplete="off"
                      className="w-full rounded-lg border border-slate-200 py-3 pl-9 pr-10 text-sm outline-none focus:border-green-600"
                    />

                    {searching && (
                      <Loader2
                        size={16}
                        className="absolute right-3 top-3.5 animate-spin text-green-700"
                      />
                    )}
                  </div>

                  {users.length > 0 && (
                    <div className="mt-1 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                      {users.map((user) => {
                        const name =
                          `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
                          user.name ||
                          "Unnamed user";

                        return (
                          <button
                            key={user._id}
                            type="button"
                            onClick={() => chooseUser(user)}
                            className="flex w-full items-center gap-3 border-b border-slate-100 p-3 text-left last:border-0 hover:bg-green-50"
                          >
                            <UserRound
                              size={18}
                              className="text-green-700"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-slate-800">
                                {name}
                              </p>
                              <p className="truncate text-[11px] text-slate-500">
                                {user.email}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {selectedUser && (
                    <div className="mt-2 flex items-center justify-between rounded-lg bg-green-50 p-3 text-xs text-green-800">
                      <span>
                        <BadgeCheck size={14} className="mr-1 inline" />
                        {form.name} selected
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUser(null);
                          setForm(initialForm);
                        }}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  )}

                  {userSearch.trim().length >= 2 &&
                    !searching &&
                    users.length === 0 &&
                    !selectedUser && (
                      <p className="mt-2 text-xs text-slate-400">
                        No users found.
                      </p>
                    )}
                </div>
              )}

              {editingId && (
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-bold text-slate-800">
                    {form.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {form.email}
                  </p>
                </div>
              )}

              <label className="block text-xs font-bold text-slate-600">
                Committee position
                <select
                  value={form.role}
                  onChange={(e) =>
                    setForm((previous) => ({
                      ...previous,
                      role: e.target.value as CommitteeRole,
                    }))
                  }
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-green-600"
                >
                  {committeeRoles.map((role) => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-bold text-slate-600">
                Appointment status
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm((previous) => ({
                      ...previous,
                      status: e.target.value as CommitteeMember["status"],
                    }))
                  }
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-green-600"
                >
                  <option value="pending">Pending</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </label>

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-xs text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving || !form.userId}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1c5634] px-4 py-3 text-sm font-bold text-white hover:bg-[#123e25] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Saving...
                  </>
                ) : editingId ? (
                  "Update appointment"
                ) : (
                  "Add committee member"
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
