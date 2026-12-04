import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import type { RoleValue } from "../services/tournamentStaffService";

interface CommitteeMember {
  _id: string;
  name: string;
  email: string;
  role: string;
}

interface CommitteeAssignment {
  userId: string;
  role: RoleValue;
}

type TournamentStatus = "Draft" | "Published";

type TournamentFormat =
  | "Knockout"
  | "League"
  | "Group Stage"
  | "Group Stage + Knockout";

interface TournamentFormData {
  name: string;
  description: string;
  sport: string;
  location: string;
  startDate: string;
  endDate: string;
  registrationDeadline: string;
  format: TournamentFormat;
  maxTeams: number;
  entryFee: number;
  status: TournamentStatus;
  committee: CommitteeAssignment[];
}

interface CreateTournamentProps {
  committeeMembers?: CommitteeMember[];
  onSubmit?: (data: TournamentFormData) => void | Promise<void>;
}

interface CommitteeRoleOption {
  label: string;
  value: RoleValue;
}

const defaultMembers: CommitteeMember[] = [
  {
    _id: "1",
    name: "John Williams",
    email: "john@example.com",
    role: "Administrator",
  },
  {
    _id: "2",
    name: "Sarah Johnson",
    email: "sarah@example.com",
    role: "Staff",
  },
  {
    _id: "3",
    name: "Michael Brown",
    email: "michael@example.com",
    role: "Staff",
  },
  {
    _id: "4",
    name: "David Wilson",
    email: "david@example.com",
    role: "Staff",
  },
];

const committeeRoles: CommitteeRoleOption[] = [
  { label: "Chairman", value: "chairman" },
  { label: "Tournament Director", value: "tournament_director" },
  { label: "General Secretary", value: "general_secretary" },
  { label: "Technical Director", value: "technical_director" },
  { label: "Competition Coordinator", value: "competition_coordinator" },
  { label: "Head of Referees", value: "head_of_referees" },
  { label: "Head of Discipline", value: "head_of_discipline" },
  { label: "Finance Manager", value: "finance_manager" },
  { label: "Sponsorship Manager", value: "sponsorship_manager" },
  { label: "Logistics Manager", value: "logistics_manager" },
  { label: "Media Manager", value: "media_manager" },
  { label: "Security Coordinator", value: "security_coordinator" },
  { label: "Medical Coordinator", value: "medical_coordinator" },
  { label: "Protocol Officer", value: "protocol_officer" },
  { label: "Welfare Officer", value: "welfare_officer" },
];

const initialForm: TournamentFormData = {
  name: "",
  description: "",
  sport: "Football",
  location: "",
  startDate: "",
  endDate: "",
  registrationDeadline: "",
  format: "Knockout",
  maxTeams: 16,
  entryFee: 0,
  status: "Draft",
  committee: [],
};

export default function CreateTournament({
  committeeMembers = defaultMembers,
  onSubmit,
}: CreateTournamentProps) {
  const [form, setForm] = useState<TournamentFormData>({
    ...initialForm,
    committee: [],
  });

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return committeeMembers;

    return committeeMembers.filter((member) =>
      `${member.name} ${member.email}`
        .toLowerCase()
        .includes(query)
    );
  }, [committeeMembers, search]);

  const selectedMembers = form.committee;

  // Type-safe updates for individual form fields.
  const updateField = <K extends keyof TournamentFormData>(
    field: K,
    value: TournamentFormData[K]
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Add or remove a committee member.
  const toggleMember = (memberId: string) => {
    setForm((previous) => {
      const alreadySelected = previous.committee.some(
        (assignment) => assignment.userId === memberId
      );

      return {
        ...previous,
        committee: alreadySelected
          ? previous.committee.filter(
              (assignment) => assignment.userId !== memberId
            )
          : [
              ...previous.committee,
              {
                userId: memberId,
                role: "competition_coordinator",
              },
            ],
      };
    });
  };

  // Update a selected member's backend role.
  const updateCommitteeRole = (
    userId: string,
    role: RoleValue
  ) => {
    setForm((previous) => ({
      ...previous,
      committee: previous.committee.map((assignment) =>
        assignment.userId === userId
          ? { ...assignment, role }
          : assignment
      ),
    }));
  };

  const resetForm = () => {
    setForm({
      ...initialForm,
      committee: [],
    });
    setSearch("");
    setError("");
  };

  const validateForm = (): string | null => {
    if (!form.name.trim()) {
      return "Tournament name is required.";
    }

    if (!form.location.trim()) {
      return "Tournament location is required.";
    }

    if (!form.startDate || !form.endDate) {
      return "Please select the tournament dates.";
    }

    const startDate = new Date(form.startDate);
    const endDate = new Date(form.endDate);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return "Please provide valid tournament dates.";
    }

    if (endDate < startDate) {
      return "End date cannot be before start date.";
    }

    if (
      form.registrationDeadline &&
      new Date(form.registrationDeadline) > startDate
    ) {
      return "Registration deadline cannot be after the tournament start date.";
    }

    if (!Number.isInteger(form.maxTeams) || form.maxTeams < 2) {
      return "Maximum teams must be at least 2.";
    }

    if (!Number.isFinite(form.entryFee) || form.entryFee < 0) {
      return "Entry fee cannot be negative.";
    }

    if (form.committee.length === 0) {
      return "Please assign at least one committee member.";
    }

    return null;
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    if (!onSubmit) {
      setError("Tournament submission handler is not configured.");
      return;
    }

    try {
      setLoading(true);

      // Send a copy of the form data to prevent accidental mutation.
      const payload: TournamentFormData = {
        ...form,
        committee: form.committee.map((assignment) => ({
          ...assignment,
        })),
      };

      await onSubmit(payload);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to create tournament.";

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      {/* Page Heading */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-400">
            <span>Tournaments</span>
            <span>/</span>
            <span className="font-semibold text-emerald-600">
              Create Tournament
            </span>
          </div>

          <h1 className="text-2xl font-black text-slate-900">
            Create Tournament
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Set up your tournament and assign its organizing committee.
          </p>
        </div>

        <span className="w-fit rounded-full bg-amber-100 px-4 py-2 text-xs font-bold text-amber-700">
          Draft Tournament
        </span>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          {/* Main Form */}
          <div className="space-y-6 xl:col-span-2">
            {/* Tournament Information */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-xl">
                  🏆
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Tournament Information
                  </h2>
                  <p className="text-xs text-slate-500">
                    Basic details about your tournament
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Tournament Name *
                  </label>

                  <input
                    required
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Lagos Inter-Club Championship"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Description
                  </label>

                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) =>
                      updateField("description", e.target.value)
                    }
                    placeholder="Describe the tournament..."
                    className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Sport *
                    </label>

                    <select
                      value={form.sport}
                      onChange={(e) => updateField("sport", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500"
                    >
                      <option>Football</option>
                      <option>Basketball</option>
                      <option>Volleyball</option>
                      <option>Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Tournament Location *
                    </label>

                    <input
                      required
                      value={form.location}
                      onChange={(e) =>
                        updateField("location", e.target.value)
                      }
                      placeholder="e.g. Lagos, Nigeria"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Schedule */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-xl">
                  📅
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Tournament Schedule
                  </h2>
                  <p className="text-xs text-slate-500">
                    Set registration and tournament dates
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Start Date *
                  </label>

                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) => {
                      updateField("startDate", e.target.value);

                      if (
                        form.endDate &&
                        form.endDate < e.target.value
                      ) {
                        updateField("endDate", "");
                      }
                    }}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    End Date *
                  </label>

                  <input
                    type="date"
                    required
                    min={form.startDate || undefined}
                    value={form.endDate}
                    onChange={(e) => updateField("endDate", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Registration Deadline
                  </label>

                  <input
                    type="date"
                    max={form.startDate || undefined}
                    value={form.registrationDeadline}
                    onChange={(e) =>
                      updateField("registrationDeadline", e.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </section>

            {/* Configuration */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-xl">
                  ⚙️
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Tournament Configuration
                  </h2>
                  <p className="text-xs text-slate-500">
                    Configure how the tournament will run
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Tournament Format
                  </label>

                  <select
                    value={form.format}
                    onChange={(e) =>
                      updateField(
                        "format",
                        e.target.value as TournamentFormat
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="Knockout">Knockout</option>
                    <option value="League">League</option>
                    <option value="Group Stage">Group Stage</option>
                    <option value="Group Stage + Knockout">
                      Group Stage + Knockout
                    </option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Maximum Teams
                  </label>

                  <input
                    type="number"
                    min="2"
                    step="1"
                    value={form.maxTeams}
                    onChange={(e) =>
                      updateField("maxTeams", Number(e.target.value))
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Entry Fee
                  </label>

                  <div className="relative">
                    <span className="absolute left-4 top-3 text-sm font-semibold text-slate-500">
                      ₦
                    </span>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.entryFee}
                      onChange={(e) =>
                        updateField("entryFee", Number(e.target.value))
                      }
                      className="w-full rounded-xl border border-slate-200 py-3 pl-9 pr-4 text-sm outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Committee Sidebar */}
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-slate-900">
                    Assign Committee
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Select staff for this tournament
                  </p>
                </div>

                <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                  {selectedMembers.length} Selected
                </span>
              </div>

              {/* Search Members */}
              <div className="relative mb-4">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search committee members..."
                  aria-label="Search committee members"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-xs outline-none focus:border-emerald-500"
                />
              </div>

              {/* Members */}
              <div className="max-h-[350px] space-y-2 overflow-y-auto">
                {filteredMembers.map((member) => {
                  const selected = selectedMembers.some(
                    (item) => item.userId === member._id
                  );

                  return (
                    <button
                      type="button"
                      key={member._id}
                      aria-pressed={selected}
                      onClick={() => toggleMember(member._id)}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                        selected
                          ? "border-emerald-500 bg-emerald-50"
                          : "border-slate-100 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600">
                        {member.name
                          .split(" ")
                          .map((word) => word[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-800">
                          {member.name}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {member.email}
                        </p>
                      </div>

                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs ${
                          selected
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-300"
                        }`}
                      >
                        {selected ? "✓" : ""}
                      </span>
                    </button>
                  );
                })}

                {filteredMembers.length === 0 && (
                  <p className="py-6 text-center text-xs text-slate-400">
                    No committee members found.
                  </p>
                )}
              </div>

              {/* Assigned Members */}
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h3 className="mb-4 text-sm font-bold text-slate-800">
                  Assigned Responsibilities
                </h3>

                {selectedMembers.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 p-5 text-center">
                    <p className="text-xs text-slate-400">
                      No members assigned yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedMembers.map((assignment) => {
                      const member = committeeMembers.find(
                        (item) => item._id === assignment.userId
                      );

                      if (!member) return null;

                      return (
                        <div key={assignment.userId}>
                          <p className="mb-2 text-xs font-semibold text-slate-700">
                            {member.name}
                          </p>

                          <select
                            value={assignment.role}
                            onChange={(e) =>
                              updateCommitteeRole(
                                assignment.userId,
                                e.target.value as RoleValue
                              )
                            }
                            aria-label={`Role for ${member.name}`}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald-500"
                          >
                            {committeeRoles.map((role) => (
                              <option key={role.value} value={role.value}>
                                {role.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            {/* Status */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 font-bold text-slate-900">
                Publication Status
              </h2>

              <select
                value={form.status}
                onChange={(e) =>
                  updateField("status", e.target.value as TournamentStatus)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500"
              >
                <option value="Draft">Save as Draft</option>
                <option value="Published">Published</option>
              </select>

              <p className="mt-3 text-xs leading-5 text-slate-400">
                Draft tournaments remain unpublished until you are ready to
                make them available.
              </p>
            </section>

            {/* Summary */}
            <section className="rounded-2xl bg-slate-950 p-5 text-white shadow-sm">
              <h2 className="mb-4 font-bold">Tournament Summary</h2>

              <div className="space-y-4 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">Sport</span>
                  <span className="font-semibold">{form.sport}</span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">Format</span>
                  <span className="font-semibold">{form.format}</span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">Maximum Teams</span>
                  <span className="font-semibold">{form.maxTeams}</span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">Committee</span>
                  <span className="font-semibold">
                    {selectedMembers.length}
                  </span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">Entry Fee</span>
                  <span className="font-semibold">
                    ₦{form.entryFee.toLocaleString()}
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
          >
            {error}
          </div>
        )}

        {/* Actions */}
        <div className="mt-8 flex flex-col-reverse justify-end gap-3 border-t border-slate-200 pt-6 sm:flex-row">
          <button
            type="button"
            onClick={resetForm}
            disabled={loading}
            className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
          >
            Reset Form
          </button>

          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-emerald-600 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Creating Tournament..." : "Create Tournament →"}
          </button>
        </div>
      </form>
    </div>
  );
}