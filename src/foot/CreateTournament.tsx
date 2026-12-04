
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronDown,
  Loader2,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Trophy,
  Users,
  X,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { tournamentApi } from "../services/tournaments";

import {
  userService,
  type SearchUser,
} from "../services/userService";

import {
  tournamentStaffService,
  type RoleValue,
} from "../services/tournamentStaffService";

/* =====================================================
   TYPES
===================================================== */

interface CommitteeRole {
  name: string;
  backendRole: RoleValue;
}

interface CommitteeAssignment {
  user: SearchUser;
  role: RoleValue;
}

interface TournamentForm {
  name: string;
  description: string;
  location: string;
  startDate: string;
  endDate: string;
  registrationOpens: string;
  registrationCloses: string;
  registrationFee: number;
  maxTeams: number;
  maxPlayersPerTeam: number;
  matchDurationMinutes: number;
  winnerPrize: number;
  runnerUpPrize: number;
  thirdPlacePrize: number;
  visibility: "public" | "private";
}

interface ApiError {
  response?: {
    data?: {
      message?: string;
      error?: string;
    };
  };
  message?: string;
}

/* =====================================================
   COMMITTEE ROLES
===================================================== */

const committeeRoles: CommitteeRole[] = [
  {
    name: "Tournament Director",
    backendRole: "tournament_director",
  },
  {
    name: "Tournament Secretary",
    backendRole: "general_secretary",
  },
  {
    name: "Finance Officer / Treasurer",
    backendRole: "finance_manager",
  },
  {
    name: "Competition Manager",
    backendRole: "competition_coordinator",
  },
  {
    name: "Head Referee",
    backendRole: "head_of_referees",
  },
  {
    name: "Medical Officer",
    backendRole: "medical_coordinator",
  },
  {
    name: "Security Officer",
    backendRole: "security_coordinator",
  },
  {
    name: "Media Officer",
    backendRole: "media_manager",
  },
  {
    name: "Sponsorship Manager",
    backendRole: "sponsorship_manager",
  },
  {
    name: "Logistics Officer",
    backendRole: "logistics_manager",
  },
  {
    name: "Disciplinary Committee",
    backendRole: "head_of_discipline",
  },
];

/* =====================================================
   INITIAL FORM
===================================================== */

const initialForm: TournamentForm = {
  name: "",
  description: "",
  location: "",
  startDate: "",
  endDate: "",
  registrationOpens: "",
  registrationCloses: "",
  registrationFee: 0,
  maxTeams: 16,
  maxPlayersPerTeam: 15,
  matchDurationMinutes: 90,
  winnerPrize: 0,
  runnerUpPrize: 0,
  thirdPlacePrize: 0,
  visibility: "public",
};

/* =====================================================
   COMPONENT
===================================================== */

export default function CreateTournament() {
  const navigate = useNavigate();

  const [form, setForm] = useState<TournamentForm>(initialForm);

  // Committee
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<SearchUser[]>([]);
  const [selectedCommittee, setSelectedCommittee] = useState<
    CommitteeAssignment[]
  >([]);

  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  // Submission
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [appointmentFailures, setAppointmentFailures] = useState<string[]>([]);
  const [createdTournamentId, setCreatedTournamentId] = useState("");

  /* =====================================================
     FORM HELPERS
  ===================================================== */

  const updateField = <K extends keyof TournamentForm>(
    field: K,
    value: TournamentForm[K]
  ) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const getUserName = (user: SearchUser) =>
    `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
    user.name ||
    user.email ||
    "Unknown User";

  /* =====================================================
     USER SEARCH
  ===================================================== */

  useEffect(() => {
    const keyword = search.trim();

    if (keyword.length < 2) {
      setUsers([]);
      setSearching(false);
      setSearchError("");
      return;
    }

    let cancelled = false;

    const timeout = setTimeout(async () => {
      try {
        setSearching(true);
        setSearchError("");

        const response = await userService.searchUsers(keyword);

        const results =
          response.data?.data ??
          response.data?.users ??
          response.data;

        if (!cancelled) {
          setUsers(Array.isArray(results) ? results : []);
        }
      } catch (err) {
        console.error("User search failed:", err);

        if (!cancelled) {
          setUsers([]);
          setSearchError("Unable to search users. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [search]);

  /* =====================================================
     COMMITTEE MANAGEMENT
  ===================================================== */

  const addCommitteeMember = (user: SearchUser) => {
    if (!user._id) return;

    const alreadySelected = selectedCommittee.some(
      (item) => item.user._id === user._id
    );

    if (alreadySelected) return;

    setSelectedCommittee((prev) => [
      ...prev,
      {
        user,
        role: "tournament_director",
      },
    ]);

    setSearch("");
    setUsers([]);
    setSearchError("");
  };

  const removeCommitteeMember = (userId: string) => {
    setSelectedCommittee((prev) =>
      prev.filter((item) => item.user._id !== userId)
    );
  };

  const updateCommitteeRole = (
    userId: string,
    role: RoleValue
  ) => {
    setSelectedCommittee((prev) =>
      prev.map((item) =>
        item.user._id === userId
          ? { ...item, role }
          : item
      )
    );
  };

  /* =====================================================
     FORM VALIDATION
  ===================================================== */

  const validateForm = (): string | null => {
    if (!form.name.trim()) {
      return "Tournament name is required.";
    }

    if (!form.startDate || !form.endDate) {
      return "Tournament start and end dates are required.";
    }

    if (form.endDate < form.startDate) {
      return "End date cannot be before start date.";
    }

    if (
      form.registrationOpens &&
      form.registrationCloses &&
      form.registrationCloses < form.registrationOpens
    ) {
      return "Registration closing date cannot be before opening date.";
    }

    if (
      form.registrationOpens &&
      form.registrationOpens > form.startDate
    ) {
      return "Registration cannot open after the tournament starts.";
    }

    if (
      form.registrationCloses &&
      form.registrationCloses > form.startDate
    ) {
      return "Registration should close before the tournament starts.";
    }

    if (
      form.registrationFee < 0 ||
      form.maxTeams < 2 ||
      form.maxTeams > 128 ||
      form.maxPlayersPerTeam < 1 ||
      form.maxPlayersPerTeam > 15 ||
      form.matchDurationMinutes < 1 ||
      form.winnerPrize < 0 ||
      form.runnerUpPrize < 0 ||
      form.thirdPlacePrize < 0
    ) {
      return "Please enter valid tournament configuration values.";
    }

    if (selectedCommittee.length === 0) {
      return "Please assign at least one committee member.";
    }

    return null;
  };

  /* =====================================================
     CREATE TOURNAMENT AND APPOINT COMMITTEE
  ===================================================== */

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setAppointmentFailures([]);
    setCreatedTournamentId("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);

      // STEP 1: Create tournament
      const tournament = await tournamentApi.create({
        name: form.name.trim(),
        description: form.description,
        location: { address: form.location.trim() },
        startDate: form.startDate,
        endDate: form.endDate,
        registrationOpens: form.registrationOpens || undefined,
        registrationCloses: form.registrationCloses || undefined,
        registrationFee: form.registrationFee,
        maxTeams: form.maxTeams,
        maxPlayersPerTeam: form.maxPlayersPerTeam,
        matchDurationMinutes: form.matchDurationMinutes,
        winnerPrize: form.winnerPrize,
        runnerUpPrize: form.runnerUpPrize,
        thirdPlacePrize: form.thirdPlacePrize,
        visibility: form.visibility,
      });

      // STEP 2: Extract tournament ID
      const tournamentId = tournament?._id || tournament?.id;

      if (!tournamentId) {
        throw new Error(
          "Tournament was created but the response did not contain its ID."
        );
      }
      setCreatedTournamentId(tournamentId);

      // STEP 3: Appoint committee members
      const appointments = await Promise.allSettled(
        selectedCommittee.map((assignment) =>
          tournamentStaffService.appoint(tournamentId, {
            userId: assignment.user._id,
            role: assignment.role,
          })
        )
      );

      // STEP 4: Collect appointment failures
      const failures: string[] = [];

      appointments.forEach((result, index) => {
        const assignment = selectedCommittee[index];

        if (result.status === "rejected") {
          const reason = result.reason as ApiError;

          failures.push(
            `${getUserName(assignment.user)}: ${
              reason.response?.data?.message ||
              reason.response?.data?.error ||
              reason.message ||
              "Appointment failed."
            }`
          );

          return;
        }

        if (result.value.data?.success === false) {
          failures.push(
            `${getUserName(assignment.user)}: ${
              result.value.data.message || "Appointment failed."
            }`
          );
        }
      });

      setAppointmentFailures(failures);

      const successfulAppointments =
        appointments.length - failures.length;

      if (failures.length > 0) {
        setSuccess(
          `Tournament created successfully. ${successfulAppointments} of ${appointments.length} committee appointments completed.`
        );
      } else {
        setSuccess(
          "Tournament created and all committee members appointed successfully!"
        );

        // Redirect only when all appointments succeed.
        setTimeout(() => {
          navigate(`/footadmin/tournaments/${tournamentId}/committee`);
        }, 1500);
      }
    } catch (err: unknown) {
      console.error("Tournament creation failed:", err);

      const apiError = err as ApiError;

      setError(
        apiError.response?.data?.message ||
          apiError.response?.data?.error ||
          apiError.message ||
          "Unable to create tournament."
      );
    } finally {
      setLoading(false);
    }
  };

  /* =====================================================
     STYLING
  ===================================================== */

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

  const labelClass =
    "mb-2 block text-xs font-bold text-slate-700";

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      {/* Heading */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <button
            type="button"
            onClick={() => navigate("/footadmin/tournaments")}
            className="mb-4 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-emerald-700"
          >
            <ArrowLeft size={15} />
            Back to tournaments
          </button>

          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
              <Trophy size={24} />
            </div>

            <div>
              <h1 className="text-2xl font-black text-slate-900">
                Create Tournament
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Configure your competition and appoint its committee.
              </p>
            </div>
          </div>
        </div>

        <span className="w-fit rounded-full bg-amber-100 px-4 py-2 text-xs font-bold text-amber-700">
          New Tournament
        </span>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6 xl:grid-cols-3">
          {/* LEFT: Tournament details */}
          <div className="space-y-6 xl:col-span-2">
            {/* Basic information */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-6 flex items-center gap-3">
                <Trophy className="text-emerald-600" size={22} />

                <div>
                  <h2 className="font-bold text-slate-900">
                    Tournament Information
                  </h2>

                  <p className="text-xs text-slate-400">
                    Enter the basic competition details.
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label className={labelClass}>
                    Tournament Name *
                  </label>

                  <input
                    required
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Lagos Football Championship"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Description
                  </label>

                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) =>
                      updateField("description", e.target.value)
                    }
                    placeholder="Describe your tournament..."
                    className={`${inputClass} resize-none`}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    <span className="inline-flex items-center gap-2">
                      <MapPin size={14} />
                      Tournament Location
                    </span>
                  </label>

                  <input
                    value={form.location}
                    onChange={(e) =>
                      updateField("location", e.target.value)
                    }
                    placeholder="Lagos, Nigeria"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Visibility
                  </label>

                  <select
                    value={form.visibility}
                    onChange={(e) =>
                      updateField(
                        "visibility",
                        e.target.value as TournamentForm["visibility"]
                      )
                    }
                    className={inputClass}
                  >
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Dates */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-6 flex items-center gap-3">
                <CalendarDays className="text-emerald-600" size={22} />

                <div>
                  <h2 className="font-bold text-slate-900">
                    Tournament Schedule
                  </h2>

                  <p className="text-xs text-slate-400">
                    Set competition and registration dates.
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    Tournament Start *
                  </label>

                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) =>
                      updateField("startDate", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Tournament End *
                  </label>

                  <input
                    type="date"
                    min={form.startDate || undefined}
                    required
                    value={form.endDate}
                    onChange={(e) =>
                      updateField("endDate", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Registration Opens
                  </label>

                  <input
                    type="date"
                    value={form.registrationOpens}
                    onChange={(e) =>
                      updateField("registrationOpens", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Registration Closes
                  </label>

                  <input
                    type="date"
                    min={form.registrationOpens || undefined}
                    value={form.registrationCloses}
                    onChange={(e) =>
                      updateField("registrationCloses", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* Configuration */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-6">
                <h2 className="font-bold text-slate-900">
                  Tournament Configuration
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Configure team capacity, match duration and prizes.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    Maximum Teams
                  </label>

                  <input
                    type="number"
                    min="2"
                    max="128"
                    value={form.maxTeams}
                    onChange={(e) =>
                      updateField("maxTeams", Number(e.target.value))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Maximum Players Per Team
                  </label>

                  <input
                    type="number"
                    min="1"
                    max="15"
                    value={form.maxPlayersPerTeam}
                    onChange={(e) =>
                      updateField(
                        "maxPlayersPerTeam",
                        Number(e.target.value)
                      )
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Match Duration (Minutes)
                  </label>

                  <input
                    type="number"
                    min="1"
                    value={form.matchDurationMinutes}
                    onChange={(e) =>
                      updateField(
                        "matchDurationMinutes",
                        Number(e.target.value)
                      )
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Registration Fee (₦)
                  </label>

                  <input
                    type="number"
                    min="0"
                    value={form.registrationFee}
                    onChange={(e) =>
                      updateField(
                        "registrationFee",
                        Number(e.target.value)
                      )
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* Prizes */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="mb-5 font-bold text-slate-900">
                Prize Configuration
              </h2>

              <div className="grid gap-5 sm:grid-cols-3">
                {(
                  [
                    ["winnerPrize", "1st Place"],
                    ["runnerUpPrize", "2nd Place"],
                    ["thirdPlacePrize", "3rd Place"],
                  ] as const
                ).map(([field, title]) => (
                  <div key={field}>
                    <label className={labelClass}>
                      {title} (₦)
                    </label>

                    <input
                      type="number"
                      min="0"
                      value={form[field]}
                      onChange={(e) =>
                        updateField(field, Number(e.target.value))
                      }
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* RIGHT: Committee */}
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Users className="text-emerald-600" size={20} />

                    <h2 className="font-bold text-slate-900">
                      Assign Committee
                    </h2>
                  </div>

                  <p className="mt-1 text-xs text-slate-400">
                    Appoint existing platform users.
                  </p>
                </div>

                <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                  {selectedCommittee.length} Selected
                </span>
              </div>

              {/* Search */}
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search users by name or email..."
                  className={`${inputClass} pl-10`}
                />

                {searching && (
                  <Loader2
                    size={16}
                    className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-emerald-600"
                  />
                )}
              </div>

              {/* Search results */}
              {users.length > 0 && (
                <div className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                  {users.map((user) => {
                    const selected = selectedCommittee.some(
                      (item) => item.user._id === user._id
                    );

                    return (
                      <button
                        key={user._id}
                        type="button"
                        disabled={selected}
                        onClick={() => addCommitteeMember(user)}
                        className="flex w-full items-center gap-3 border-b border-slate-100 p-3 text-left last:border-0 hover:bg-emerald-50 disabled:opacity-50"
                      >
                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                          {getUserName(user)
                            .split(" ")
                            .map((part) => part[0])
                            .slice(0, 2)
                            .join("")}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-800">
                            {getUserName(user)}
                          </p>

                          <p className="truncate text-[10px] text-slate-400">
                            {user.email}
                          </p>
                        </div>

                        {selected ? (
                          <Check size={17} className="text-emerald-600" />
                        ) : (
                          <Plus size={17} className="text-slate-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {searchError && (
                <p className="mt-3 text-xs text-red-600">
                  {searchError}
                </p>
              )}

              {search.trim().length >= 2 &&
                !searching &&
                users.length === 0 &&
                !searchError && (
                  <p className="mt-3 text-xs text-slate-400">
                    No users found.
                  </p>
                )}

              {/* Selected members */}
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h3 className="mb-4 text-sm font-bold text-slate-800">
                  Assigned Members
                </h3>

                {selectedCommittee.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center">
                    <Users
                      size={25}
                      className="mx-auto text-slate-300"
                    />

                    <p className="mt-3 text-xs text-slate-400">
                      No committee members selected.
                    </p>

                    <p className="mt-1 text-[10px] text-slate-400">
                      Search for users above.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedCommittee.map((assignment) => (
                      <div
                        key={assignment.user._id}
                        className="rounded-xl border border-slate-200 p-3"
                      >
                        <div className="mb-3 flex items-center gap-2">
                          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                            {getUserName(assignment.user)
                              .split(" ")
                              .map((part) => part[0])
                              .slice(0, 2)
                              .join("")}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-slate-800">
                              {getUserName(assignment.user)}
                            </p>

                            <p className="truncate text-[10px] text-slate-400">
                              {assignment.user.email}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              removeCommitteeMember(assignment.user._id)
                            }
                            className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="Remove member"
                          >
                            <X size={15} />
                          </button>
                        </div>

                        <label className={labelClass}>
                          Assigned Role
                        </label>

                        <div className="relative">
                          <select
                            value={assignment.role}
                            onChange={(e) =>
                              updateCommitteeRole(
                                assignment.user._id,
                                e.target.value as RoleValue
                              )
                            }
                            className={`${inputClass} appearance-none pr-9 text-xs`}
                          >
                            {committeeRoles.map((role) => (
                              <option
                                key={role.backendRole}
                                value={role.backendRole}
                              >
                                {role.name}
                              </option>
                            ))}
                          </select>

                          <ChevronDown
                            size={15}
                            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Summary */}
            <section className="rounded-2xl bg-slate-950 p-5 text-white">
              <h2 className="mb-5 font-bold">
                Tournament Summary
              </h2>

              <div className="space-y-4 text-xs">
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">Tournament</span>

                  <span className="max-w-36 truncate font-semibold">
                    {form.name || "Not specified"}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-slate-400">Maximum Teams</span>
                  <b>{form.maxTeams}</b>
                </div>

                <div className="flex justify-between">
                  <span className="text-slate-400">Entry Fee</span>
                  <b>₦{form.registrationFee.toLocaleString()}</b>
                </div>

                <div className="flex justify-between">
                  <span className="text-slate-400">Committee Members</span>
                  <b>{selectedCommittee.length}</b>
                </div>

                <div className="flex justify-between">
                  <span className="text-slate-400">Visibility</span>
                  <b className="capitalize">{form.visibility}</b>
                </div>
              </div>

              <div className="mt-5 border-t border-white/10 pt-4">
                <div className="flex items-center gap-2 text-xs text-emerald-400">
                  <ShieldCheck size={16} />
                  Committee appointments enabled
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Feedback */}
        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <div className="flex items-center gap-2 font-bold">
              <Check size={18} />
              {success}
            </div>

            {appointmentFailures.length > 0 && (
              <div className="mt-3 space-y-2">
                <p className="font-semibold">
                  Appointments requiring attention:
                </p>

                {appointmentFailures.map((failure, index) => (
                  <p key={index} className="text-xs">
                    • {failure}
                  </p>
                ))}
                {createdTournamentId && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/footadmin/tournaments/${createdTournamentId}/committee`,
                      )
                    }
                    className="mt-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    Review tournament committee
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="mt-8 flex flex-col-reverse justify-end gap-3 border-t border-slate-200 pt-6 sm:flex-row">
          <button
            type="button"
            disabled={loading}
            onClick={() => navigate("/footadmin/tournaments")}
            className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Creating Tournament...
              </>
            ) : (
              <>
                <Trophy size={17} />
                Create Tournament
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
