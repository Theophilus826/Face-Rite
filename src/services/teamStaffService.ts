import API from "../features/Api";

export type TeamStaffRole =
  | "team_manager"
  | "head_coach"
  | "assistant_coach"
  | "goalkeeper_coach"
  | "fitness_coach"
  | "team_secretary"
  | "medical_officer"
  | "physiotherapist"
  | "kit_manager"
  | "team_analyst"
  | "other_staff";

export interface TeamStaff {
  _id: string;
  team: string;
  user: {
    _id: string;
    name: string;
    email?: string;
    avatar?: string;
  } | string;
  role: TeamStaffRole;
  status: "pending" | "accepted" | "declined";
  isActive: boolean;
  permissions: string[];
  assignedAt?: string;
  acceptedAt?: string;
  declinedAt?: string;
  deactivatedAt?: string;
  createdAt?: string;
}

const base = (teamId: string) =>
  `/teams/staff/${teamId}/staff`;

export const teamStaffService = {
  getStaff: async (
    teamId: string,
    params: { role?: string; status?: string; page?: number; limit?: number } = {}
  ) => {
    const response = await API.get(base(teamId), { params });
    return response.data;
  },

  appoint: async (
    teamId: string,
    data: { userId: string; role: TeamStaffRole }
  ) => {
    const response = await API.post(base(teamId), data);
    return response.data;
  },

  update: async (
    teamId: string,
    staffId: string,
    role: TeamStaffRole
  ) => {
    const response = await API.put(
      `${base(teamId)}/${staffId}`,
      { role }
    );
    return response.data;
  },

  deactivate: async (teamId: string, staffId: string) => {
    const response = await API.patch(
      `${base(teamId)}/${staffId}/deactivate`
    );
    return response.data;
  },

  reactivate: async (teamId: string, staffId: string) => {
    const response = await API.patch(
      `${base(teamId)}/${staffId}/reactivate`
    );
    return response.data;
  },

  searchUsers: async (query: string) => {
    const response = await API.get("/users/search", {
      params: { q: query },
    });
    return response.data.users || [];
  },
};
