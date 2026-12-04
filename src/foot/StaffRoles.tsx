import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import {
  ArrowUpRight,
  BadgeCheck,
  BriefcaseBusiness,
  Crown,
  Plus,
  Search,
  ShieldCheck,
  Users,
  X,
  Loader2,
  UserRound,
} from "lucide-react";

import { userService, type SearchUser } from "../services/userService";

import { getApiError } from "./api/client";
import {
  tournamentStaffService,
  type ManagedTournament,
  type RoleValue,
} from "../services/tournamentStaffService";

/* =====================================================
   TYPES
===================================================== */

type Role = {
  name: string;
  group: string;
  level: string;
  description: string;
  permissions: string[];
  icon: typeof ShieldCheck;
  backendRole?: RoleValue;
};

interface StaffRolesProps {
  tournamentId?: string;
}

/* =====================================================
   ROLE CATALOGUE
===================================================== */

const roles: Role[] = [
  {
    name: "Platform Super Admin",
    group: "Platform",
    level: "Level 1",
    description:
      "Full control of the platform, tenants, security and global configuration.",
    permissions: ["All tournaments", "Platform settings", "User access"],
    icon: Crown,
  },
  {
    name: "Platform Administrator",
    group: "Platform",
    level: "Level 1",
    description:
      "Manages platform operations, support and account administration.",
    permissions: ["User support", "Platform operations"],
    icon: ShieldCheck,
  },
  {
    name: "Tournament Director",
    group: "Tournament",
    level: "Level 2",
    description: "Owns the competition and makes final operational decisions.",
    permissions: ["Tournament settings", "Staff approvals", "Reports"],
    icon: Crown,
    backendRole: "tournament_director",
  },
  {
    name: "Tournament Organizer",
    group: "Tournament",
    level: "Level 2",
    description: "Coordinates tournament setup, registration and delivery.",
    permissions: ["Teams", "Fixtures", "Announcements"],
    icon: BriefcaseBusiness,
  },
  {
    name: "Tournament Secretary",
    group: "Tournament",
    level: "Level 3",
    description:
      "Maintains official records, correspondence and meeting notes.",
    permissions: ["Records", "Registrations", "Documents"],
    icon: BriefcaseBusiness,
    backendRole: "general_secretary",
  },
  {
    name: "Finance Officer / Treasurer",
    group: "Tournament",
    level: "Level 3",
    description:
      "Tracks entry fees, expenses, refunds and financial reporting.",
    permissions: ["Payments", "Refunds", "Finance reports"],
    icon: BriefcaseBusiness,
    backendRole: "finance_manager",
  },
  {
    name: "Competition Manager",
    group: "Tournament",
    level: "Level 3",
    description:
      "Runs the competition format, groups, draws and match schedule.",
    permissions: ["Groups & draws", "Fixtures", "Standings"],
    icon: BriefcaseBusiness,
    backendRole: "competition_coordinator",
  },
  {
    name: "Head Referee",
    group: "Match Operations",
    level: "Level 3",
    description: "Assigns referees and oversees officiating standards.",
    permissions: ["Referee assignments", "Match reports"],
    icon: BadgeCheck,
    backendRole: "head_of_referees",
  },
  {
    name: "Match Referee",
    group: "Match Operations",
    level: "Level 3",
    description: "Records match events, scores, cards and official decisions.",
    permissions: ["Assigned matches", "Match events"],
    icon: BadgeCheck,
  },
  {
    name: "Match Commissioner",
    group: "Match Operations",
    level: "Level 3",
    description:
      "Supervises match-day compliance and submits commissioner reports.",
    permissions: ["Match-day reports", "Compliance"],
    icon: BadgeCheck,
  },
  {
    name: "Medical Officer",
    group: "Match Operations",
    level: "Level 3",
    description: "Coordinates first aid, player welfare and incident records.",
    permissions: ["Medical incidents", "Match-day access"],
    icon: BadgeCheck,
    backendRole: "medical_coordinator",
  },
  {
    name: "Security Officer",
    group: "Match Operations",
    level: "Level 3",
    description:
      "Coordinates venue safety, crowd control and security incidents.",
    permissions: ["Security reports", "Venue operations"],
    icon: BadgeCheck,
    backendRole: "security_coordinator",
  },
  {
    name: "Team Manager",
    group: "Team & Participants",
    level: "Level 4",
    description: "Manages one assigned team, its squad and team submissions.",
    permissions: ["Team profile", "Squad", "Team payments"],
    icon: Users,
  },
  {
    name: "Team Coach",
    group: "Team & Participants",
    level: "Level 4",
    description: "Manages coaching information and eligible squad details.",
    permissions: ["Squad view", "Team details"],
    icon: Users,
  },
  {
    name: "Team Captain",
    group: "Team & Participants",
    level: "Level 4",
    description: "Acts as the team's on-field representative.",
    permissions: ["Team notices", "Match-day details"],
    icon: Users,
  },
  {
    name: "Player",
    group: "Team & Participants",
    level: "Level 5",
    description:
      "Views personal registration, fixtures and competition information.",
    permissions: ["Own profile", "Fixtures", "Notices"],
    icon: Users,
  },
  {
    name: "Media Officer",
    group: "Event Support",
    level: "Level 3",
    description: "Publishes approved media, photos and competition updates.",
    permissions: ["Media library", "News"],
    icon: BriefcaseBusiness,
    backendRole: "media_manager",
  },
  {
    name: "Public Relations Officer",
    group: "Event Support",
    level: "Level 3",
    description: "Coordinates public communication and official announcements.",
    permissions: ["Announcements", "Public updates"],
    icon: BriefcaseBusiness,
  },
  {
    name: "Sponsorship Manager",
    group: "Event Support",
    level: "Level 3",
    description: "Manages sponsor records, packages and deliverables.",
    permissions: ["Sponsor records", "Deliverables"],
    icon: BriefcaseBusiness,
    backendRole: "sponsorship_manager",
  },
  {
    name: "Logistics Officer",
    group: "Event Support",
    level: "Level 3",
    description: "Coordinates equipment, transport and event-day logistics.",
    permissions: ["Logistics", "Equipment"],
    icon: BriefcaseBusiness,
    backendRole: "logistics_manager",
  },
  {
    name: "Venue Manager",
    group: "Event Support",
    level: "Level 3",
    description: "Manages pitches, facilities, access and venue readiness.",
    permissions: ["Venue details", "Pitch schedule"],
    icon: BriefcaseBusiness,
  },
  {
    name: "Registration Officer",
    group: "Event Support",
    level: "Level 3",
    description:
      "Checks team and player submissions against entry requirements.",
    permissions: ["Applications", "Eligibility"],
    icon: BriefcaseBusiness,
  },
  {
    name: "Disciplinary Committee",
    group: "Event Support",
    level: "Level 3",
    description:
      "Reviews misconduct reports and records disciplinary outcomes.",
    permissions: ["Cases", "Sanctions", "Appeals"],
    icon: ShieldCheck,
    backendRole: "head_of_discipline",
  },
  {
    name: "Results & Statistics Officer",
    group: "Event Support",
    level: "Level 3",
    description:
      "Verifies results and maintains official competition statistics.",
    permissions: ["Results", "Statistics", "Standings"],
    icon: BriefcaseBusiness,
  },
];

const groups = [
  "All roles",
  "Platform",
  "Tournament",
  "Match Operations",
  "Team & Participants",
  "Event Support",
];

/* =====================================================
   COMPONENT
===================================================== */

export default function StaffRoles({ tournamentId }: StaffRolesProps) {
  // Role catalogue filters
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All roles");

  // Invitation modal
  const [showInvite, setShowInvite] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("Tournament Director");
  const [selectedUser, setSelectedUser] = useState<SearchUser | null>(null);

  // Submission state
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // User search state
  const [userSearch, setUserSearch] = useState("");
  const [users, setUsers] = useState<SearchUser[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [userSearchError, setUserSearchError] = useState("");
  const [managedTournaments, setManagedTournaments] = useState<
    ManagedTournament[]
  >([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [loadingTournaments, setLoadingTournaments] = useState(!tournamentId);
  const [tournamentLoadError, setTournamentLoadError] = useState("");
  const [tournamentLoadAttempt, setTournamentLoadAttempt] = useState(0);

  const assignmentTournamentId = tournamentId || selectedTournamentId;

  /* =====================================================
     DERIVED DATA
  ===================================================== */

  const appointableRoles = useMemo(
    () => roles.filter((role) => role.backendRole),
    [],
  );

  const selectedRole = appointableRoles.find(
    (role) => role.name === inviteRole,
  );
  const selectedTournament = managedTournaments.find(
    (tournament) => tournament._id === assignmentTournamentId,
  );

  const filtered = useMemo(
    () =>
      roles.filter((role) => {
        const matchesGroup = group === "All roles" || role.group === group;

        const searchText =
          `${role.name} ${role.description} ${role.group}`.toLowerCase();

        return matchesGroup && searchText.includes(query.toLowerCase());
      }),
    [group, query],
  );

  useEffect(() => {
    if (tournamentId) {
      setLoadingTournaments(false);
      return;
    }

    let active = true;
    setLoadingTournaments(true);
    setTournamentLoadError("");

    tournamentStaffService
      .getManagedTournaments()
      .then(({ data }) => {
        if (active) {
          setManagedTournaments(data.tournaments);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          console.error("Managed tournament lookup failed:", error);
          setTournamentLoadError(getApiError(error));
        }
      })
      .finally(() => {
        if (active) {
          setLoadingTournaments(false);
        }
      });

    return () => {
      active = false;
    };
  }, [tournamentId, tournamentLoadAttempt]);

  /* =====================================================
     USER SEARCH
  ===================================================== */

  useEffect(() => {
    const search = userSearch.trim();

    if (search.length < 2 || selectedUser) {
      setUsers([]);
      setSearchingUsers(false);
      setUserSearchError("");
      return;
    }

    let cancelled = false;

    const timeout = setTimeout(async () => {
      try {
        setSearchingUsers(true);
        setUserSearchError("");

        const response = await userService.searchUsers(search);

        const results =
          response.data?.data ?? response.data?.users ?? response.data;

        if (!cancelled) {
          setUsers(Array.isArray(results) ? results : []);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("User search failed:", error);
          setUsers([]);
          setUserSearchError("Unable to search users. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setSearchingUsers(false);
        }
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [userSearch, selectedUser]);

  /* =====================================================
     INVITATION HELPERS
  ===================================================== */

  function resetInvite() {
    setInviteName("");
    setInviteEmail("");
    setInviteRole("Tournament Director");
    setSelectedUser(null);

    setUserSearch("");
    setUsers([]);
    setUserSearchError("");

    setSubmitError("");
    setSent(false);
    setSending(false);
  }

  function openInvite(roleName?: string) {
    resetInvite();

    const supportedRole = appointableRoles.find(
      (role) => role.name === roleName,
    );

    setInviteRole(supportedRole?.name ?? "Tournament Director");

    setShowInvite(true);
  }

  function closeInvite() {
    if (sending) return;

    setShowInvite(false);
    resetInvite();
  }

  function selectUser(user: SearchUser) {
    const fullName =
      `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
      user.name ||
      "";

    setSelectedUser(user);

    setInviteName(fullName);
    setInviteEmail(user.email || "");

    setUserSearch("");
    setUsers([]);
    setSearchingUsers(false);

    setUserSearchError("");
    setSubmitError("");
  }

  /* =====================================================
     SUBMIT APPOINTMENT
  ===================================================== */

  async function submitInvite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!assignmentTournamentId) {
      setSubmitError("A tournament ID is required.");
      return;
    }

    if (!selectedUser?._id) {
      setUserSearchError("Please search for and select an existing user.");
      return;
    }

    if (!selectedRole?.backendRole) {
      setSubmitError("Please select a role supported by the staff system.");
      return;
    }

    try {
      setSending(true);
      setSubmitError("");

      const response = await tournamentStaffService.appoint(
        assignmentTournamentId,
        {
          userId: selectedUser._id,
          role: selectedRole.backendRole,
        },
      );

      if (response.data?.success === false) {
        throw new Error(
          response.data.message || "The appointment could not be created.",
        );
      }

      setSent(true);
    } catch (error: unknown) {
      console.error("Staff appointment failed:", error);

      const axiosError = error as {
        response?: {
          data?: {
            message?: string;
            error?: string;
          };
        };
        message?: string;
      };

      setSubmitError(
        axiosError.response?.data?.message ||
          axiosError.response?.data?.error ||
          axiosError.message ||
          "Unable to send the staff invitation. Please try again.",
      );
    } finally {
      setSending(false);
    }
  }

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-[10px] font-extrabold tracking-[.2em] text-green-700">
            PEOPLE & PERMISSIONS
          </div>

          <h1 className="mt-2 font-[Manrope] text-3xl font-extrabold tracking-tight text-[#14261b]">
            Staff & roles
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Build your tournament team and give every person the right level of
            access.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openInvite()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1c5634] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#123e25]"
        >
          <Plus size={17} />
          Invite staff member
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            Available roles
            <ShieldCheck size={18} className="text-green-700" />
          </div>

          <div className="mt-3 font-[Manrope] text-3xl font-extrabold text-slate-900">
            {roles.length}
          </div>

          <div className="mt-1 text-xs text-slate-400">
            Across five role groups
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            Role groups
            <BriefcaseBusiness size={18} className="text-green-700" />
          </div>

          <div className="mt-3 font-[Manrope] text-3xl font-extrabold text-slate-900">
            {groups.length - 1}
          </div>

          <div className="mt-1 text-xs text-slate-400">
            From platform to event support
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            Assignable roles
            <Users size={18} className="text-green-700" />
          </div>

          <div className="mt-3 font-[Manrope] text-3xl font-extrabold text-slate-900">
            {appointableRoles.length}
          </div>

          <div className="mt-1 text-xs text-slate-400">
            Supported by the backend
          </div>
        </div>
      </div>

      {/* Recommendation */}
      <div className="rounded-xl border border-green-100 bg-[#f0f7ed] p-5 sm:flex sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-bold text-[#21482c]">
            Recommended: assign roles per tournament
          </div>

          <p className="mt-1 max-w-3xl text-xs leading-6 text-[#667b69]">
            A person can have different responsibilities in different
            competitions. Keep permissions limited to the tournament and
            responsibilities they are assigned.
          </p>
        </div>

        <span className="mt-3 inline-flex w-fit rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-green-800 sm:mt-0">
          Least-privilege access
        </span>
      </div>

      {/* Role catalogue */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-[Manrope] text-lg font-extrabold text-slate-900">
              Role catalogue
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Browse recommended responsibilities and access boundaries.
            </p>
          </div>

          <div className="relative md:w-72">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search roles..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />
          </div>
        </div>

        {/* Group filters */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {groups.map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => setGroup(item)}
              className={`whitespace-nowrap rounded-full px-3.5 py-2 text-[11px] font-bold transition ${
                group === item
                  ? "bg-[#173b27] text-white"
                  : "border border-slate-200 bg-white text-slate-500 hover:border-green-300 hover:text-green-800"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {/* Role cards */}
        <div className="grid gap-3 lg:grid-cols-2">
          {filtered.map((role) => {
            const Icon = role.icon;
            const canAppoint = Boolean(role.backendRole);

            return (
              <article
                key={role.name}
                className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-green-200 hover:shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-800">
                    <Icon size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {role.name}
                      </h3>

                      <span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-bold text-slate-500">
                        {role.level}
                      </span>
                    </div>

                    <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-green-700">
                      {role.group}
                    </p>

                    <p className="mt-3 text-xs leading-5 text-slate-500">
                      {role.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {role.permissions.map((permission) => (
                        <span
                          key={permission}
                          className="rounded-md border border-slate-100 bg-slate-50 px-2 py-1 text-[9px] font-semibold text-slate-500"
                        >
                          {permission}
                        </span>
                      ))}
                    </div>

                    {!canAppoint && (
                      <p className="mt-3 text-[10px] text-amber-700">
                        Not yet supported by the backend appointment roles.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    title={
                      canAppoint
                        ? `Invite as ${role.name}`
                        : `${role.name} is not currently assignable`
                    }
                    disabled={!canAppoint}
                    onClick={() => openInvite(role.name)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-400 hover:border-green-300 hover:text-green-800 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ArrowUpRight size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {!filtered.length && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
            No roles match that search.
          </div>
        )}
      </div>

      {/* Invitation modal */}
      {showInvite && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/40 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeInvite();
          }}
        >
          <div className="my-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-[Manrope] text-xl font-extrabold text-slate-900">
                  Invite a staff member
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Select an existing user and assign a tournament staff role.
                </p>
              </div>

              <button
                type="button"
                onClick={closeInvite}
                disabled={sending}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-40"
              >
                <X size={18} />
              </button>
            </div>

            {/* Success state */}
            {sent ? (
              <div className="mt-6 rounded-xl bg-green-50 p-4 text-sm text-green-900">
                <div className="flex items-center gap-2">
                  <BadgeCheck size={20} />
                  <b>Staff appointment created!</b>
                </div>

                <div className="mt-3 space-y-1 text-xs">
                  <p>
                    <strong>User:</strong> {inviteName}
                  </p>

                  <p>
                    <strong>Email:</strong> {inviteEmail}
                  </p>

                  <p>
                    <strong>Role:</strong> {inviteRole}
                  </p>
                  {selectedTournament && (
                    <p>
                      <strong>Tournament:</strong>{" "}
                      {selectedTournament.name}
                    </p>
                  )}
                  <p>
                    <strong>Appointment status:</strong> Pending
                  </p>
                </div>

                <p className="mt-3 text-xs leading-5 text-green-800">
                  The appointment has been saved. The selected user must accept
                  it before becoming an active tournament staff member.
                </p>

                <button
                  type="button"
                  onClick={closeInvite}
                  className="mt-4 rounded-lg bg-[#1c5634] px-4 py-2 text-xs font-bold text-white"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submitInvite} className="mt-6 space-y-4">
                {!tournamentId && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600">
                      Tournament
                      <select
                        required
                        value={selectedTournamentId}
                        onChange={(e) => {
                          setSelectedTournamentId(e.target.value);
                          setSubmitError("");
                        }}
                        disabled={
                          loadingTournaments || managedTournaments.length === 0
                        }
                        className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-green-600 disabled:bg-slate-50"
                      >
                        <option value="">
                          {loadingTournaments
                            ? "Loading tournaments..."
                            : managedTournaments.length
                              ? "Select a tournament"
                              : "No managed tournaments available"}
                        </option>
                        {managedTournaments.map((tournament) => (
                          <option
                            key={tournament._id}
                            value={tournament._id}
                          >
                            {tournament.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    {tournamentLoadError && (
                      <div className="mt-2 flex items-center justify-between gap-3 rounded-lg bg-red-50 p-3 text-xs text-red-600">
                        <span>{tournamentLoadError}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setTournamentLoadAttempt((attempt) => attempt + 1)
                          }
                          className="shrink-0 font-bold underline"
                        >
                          Retry
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* User search */}
                <div className="relative">
                  <label className="block text-xs font-bold text-slate-600">
                    Search existing user
                    <div className="relative mt-2">
                      <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        value={userSearch}
                        onChange={(e) => {
                          const value = e.target.value;

                          setUserSearch(value);

                          if (selectedUser) {
                            setSelectedUser(null);
                            setInviteName("");
                            setInviteEmail("");
                          }

                          setUserSearchError("");
                          setSubmitError("");
                        }}
                        placeholder="Search by name or email..."
                        autoComplete="off"
                        className="w-full rounded-lg border border-slate-200 py-3 pl-9 pr-10 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                      />

                      {searchingUsers && (
                        <Loader2
                          size={17}
                          className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-green-700"
                        />
                      )}
                    </div>
                  </label>

                  {/* Search results */}
                  {users.length > 0 && (
                    <div className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl">
                      {users.map((user) => {
                        const fullName =
                          `${user.firstName || ""} ${
                            user.lastName || ""
                          }`.trim() ||
                          user.name ||
                          "Unnamed user";

                        return (
                          <button
                            type="button"
                            key={user._id}
                            onClick={() => selectUser(user)}
                            className="flex w-full items-center gap-3 border-b border-slate-100 p-3 text-left transition last:border-0 hover:bg-green-50"
                          >
                            {user.avatar ? (
                              <img
                                src={user.avatar}
                                alt=""
                                className="h-10 w-10 shrink-0 rounded-full object-cover"
                              />
                            ) : (
                              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-green-100 text-green-800">
                                <UserRound size={18} />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold text-slate-800">
                                {fullName}
                              </p>

                              <p className="truncate text-[11px] text-slate-500">
                                {user.email || "No email address"}
                              </p>
                            </div>

                            <ArrowUpRight
                              size={15}
                              className="text-slate-400"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {userSearch.trim().length > 0 &&
                  userSearch.trim().length < 2 && (
                    <p className="text-[11px] text-slate-400">
                      Enter at least 2 characters to search.
                    </p>
                  )}

                {userSearchError && (
                  <p className="rounded-lg bg-red-50 p-3 text-xs text-red-600">
                    {userSearchError}
                  </p>
                )}

                {userSearch.trim().length >= 2 &&
                  !searchingUsers &&
                  users.length === 0 &&
                  !userSearchError &&
                  !selectedUser && (
                    <p className="text-xs text-slate-400">
                      No users found. Try another name or email.
                    </p>
                  )}

                {/* Selected user */}
                {selectedUser && (
                  <div className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 p-3">
                    {selectedUser.avatar ? (
                      <img
                        src={selectedUser.avatar}
                        alt=""
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="grid h-10 w-10 place-items-center rounded-full bg-green-100 text-green-800">
                        <UserRound size={18} />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-green-900">
                        {inviteName}
                      </p>

                      <p className="truncate text-[11px] text-green-700">
                        {inviteEmail}
                      </p>

                      <p className="mt-1 text-[10px] text-green-700">
                        Existing user selected
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUser(null);
                        setInviteName("");
                        setInviteEmail("");
                      }}
                      className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                      title="Remove selected user"
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}

                {/* Name */}
                <label className="block text-xs font-bold text-slate-600">
                  Full name
                  <input
                    required
                    value={inviteName}
                    readOnly={!!selectedUser}
                    className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none focus:border-green-600 read-only:bg-slate-50"
                    placeholder="Full name"
                  />
                </label>

                {/* Email */}
                <label className="block text-xs font-bold text-slate-600">
                  Email address
                  <input
                    required
                    type="email"
                    value={inviteEmail}
                    readOnly={!!selectedUser}
                    className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none focus:border-green-600 read-only:bg-slate-50"
                    placeholder="name@example.com"
                  />
                </label>

                {/* Role */}
                <label className="block text-xs font-bold text-slate-600">
                  Staff role
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    disabled={sending}
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-green-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {appointableRoles.map((role) => (
                      <option key={role.name} value={role.name}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </label>

                {submitError && (
                  <p className="rounded-lg bg-red-50 p-3 text-xs text-red-600">
                    {submitError}
                  </p>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={
                    !selectedUser?._id ||
                    !selectedRole?.backendRole ||
                    sending ||
                    !assignmentTournamentId
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1c5634] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#123e25] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Assigning staff member...
                    </>
                  ) : (
                    "Assign staff member"
                  )}
                </button>

                <p className="text-[10px] leading-5 text-slate-400">
                  The selected user will receive a pending appointment. They
                  must accept before their staff access becomes active.
                </p>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
