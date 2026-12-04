
import {
  tournamentStaffService,
  type TournamentStaff,
  type RoleValue,
  type StaffApiResponse,
} from "./tournamentStaffService";

/* =====================================================
   COMMITTEE TYPES
===================================================== */

export type CommitteeRole =
  | "chairman"
  | "general_secretary"
  | "finance_manager";

export interface CommitteeMember {
  _id: string;
  userId: string;
  name: string;
  email: string;
  avatar?: string;
  role: CommitteeRole;
  status: "pending" | "active" | "suspended";
}

export interface SaveCommitteeData {
  userId: string;
  role: CommitteeRole;
}

/* =====================================================
   HELPERS
===================================================== */

function getStaffRecords(
  response: StaffApiResponse
): TournamentStaff[] {
  const data = response.data;

  if (Array.isArray(data)) return data;

  if (data && typeof data === "object") {
    if ("staff" in data && Array.isArray(data.staff)) {
      return data.staff;
    }

    if ("results" in data && Array.isArray(data.results)) {
      return data.results;
    }

    if ("data" in data && Array.isArray(data.data)) {
      return data.data;
    }
  }

  return response.staff || response.results || [];
}

function normalizeMember(
  staff: TournamentStaff
): CommitteeMember {
  const user =
    typeof staff.user === "string"
      ? null
      : staff.user;

  const userId =
    typeof staff.user === "string"
      ? staff.user
      : staff.user._id;

  const name =
    user?.fullName ||
    user?.name ||
    `${user?.firstName || ""} ${user?.lastName || ""}`.trim() ||
    "Unknown user";

  return {
    _id: staff._id,
    userId,
    name,
    email: user?.email || "",
    avatar: user?.avatar || "",
    role: staff.role as CommitteeRole,
    status: !staff.isActive || staff.status === "declined"
      ? "suspended"
      : staff.status === "accepted"
        ? "active"
        : "pending",
  };
}

function isCommitteeRole(
  role: RoleValue
): role is CommitteeRole {
  return [
    "chairman",
    "general_secretary",
    "finance_manager",
  ].includes(role);
}

/* =====================================================
   COMMITTEE SERVICE
===================================================== */

export const committeeService = {
  /**
   * Get committee members for a tournament.
   */
  getAll: async (tournamentId: string) => {
    const response =
      await tournamentStaffService.getAll(tournamentId);

    const records = getStaffRecords(response.data);

    return records
      .filter((member) => isCommitteeRole(member.role))
      .map(normalizeMember);
  },

  /**
   * Appoint an existing user to a committee position.
   */
  appoint: async (
    tournamentId: string,
    data: SaveCommitteeData
  ) => {
    return tournamentStaffService.appoint(tournamentId, {
      userId: data.userId,
      role: data.role,
    });
  },

  /**
   * Update a committee member's position.
   */
  update: async (
    tournamentId: string,
    memberId: string,
    data: Pick<SaveCommitteeData, "role">
  ) => {
    return tournamentStaffService.update(
      tournamentId,
      memberId,
      { role: data.role }
    );
  },

  /**
   * Deactivate a committee appointment.
   * Uses the existing backend deactivate endpoint.
   */
  remove: async (
    tournamentId: string,
    memberId: string
  ) => {
    return tournamentStaffService.deactivate(
      tournamentId,
      memberId
    );
  },

  /**
   * Reactivate a previously deactivated appointment.
   */
  reactivate: async (
    tournamentId: string,
    memberId: string
  ) => {
    return tournamentStaffService.reactivate(
      tournamentId,
      memberId
    );
  },
};
