
import { isAxiosError } from "axios";
import API from "../features/Api";

// ========================================
// TEAM TYPES
// ========================================

export interface TeamMembership {
  _id?: string;
  role?: string;
  status?: string;
  isActive?: boolean;
}

export interface Team {
  _id: string;
  name: string;
  nickname?: string;
  logo?: string;
  country?: string;
  state?: string;
  city?: string;
  lga?: string;
  community?: string;
  address?: string;
  approvalStatus?: string;
  createdAt?: string;
  registeredBy?: TeamRegistrationApplicant | string;
  approvedBy?: TeamRegistrationApplicant | string;
  approvedAt?: string | null;
  rejectedBy?: TeamRegistrationApplicant | string;
  rejectedAt?: string | null;
  rejectionReason?: string;
  membership?: TeamMembership;
}

export interface TeamRegistrationApplicant {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
}

export interface TeamRegistrationInput {
  name: string;
  nickname?: string;
  logo?: string;
  country: string;
  state: string;
  city: string;
  lga?: string;
  community?: string;
  address?: string;
}

export type TeamRegistrationStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "suspended";

export type TeamRegistration = Team & {
  approvalStatus: TeamRegistrationStatus;
  registeredBy: TeamRegistrationApplicant | string;
};

// ========================================
// DASHBOARD TYPES
// ========================================

export interface TeamDashboardStats {
  totalPlayers: number;
  tournaments: number;
  upcomingMatches: number;
  pendingTransfers: number;
}

export interface DashboardTournament {
  _id: string;
  name: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  logo?: string;
}

export interface DashboardFixture {
  _id: string;
  matchNumber: number;
  round: string;
  scheduledAt: string;
  status: string;
  venue?: string;

  tournament?: {
    _id: string;
    name: string;
    startDate?: string;
    status?: string;
  };

  homeTeam?: {
    _id: string;
    teamName: string;
    teamLogo?: string;
  };

  awayTeam?: {
    _id: string;
    teamName: string;
    teamLogo?: string;
  };
}

export interface TeamDashboardActivity {
  _id: string;
  title: string;
  description?: string;
  createdAt: string;
}

export interface TeamDashboard {
  team: Team;
  stats: TeamDashboardStats;
  upcomingFixtures: DashboardFixture[];
  tournaments: DashboardTournament[];
  recentActivities: TeamDashboardActivity[];
}

export function getTeamServiceErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (isAxiosError<{ message?: unknown }>(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  return error instanceof Error && error.message
    ? error.message
    : fallback;
}

// ========================================
// RESPONSE HELPERS
// ========================================

function extractTeams(response: any): Team[] {
  const candidates = [
    response?.teams,
    response?.data?.teams,
    response?.data?.data,
    response?.data,
    response?.results,
  ];

  const teams = candidates.find(Array.isArray) || [];

  return teams
    .map((item: any) => {
      // Support both flat teams and membership-wrapped teams.
      const team = item?.team || item;

      if (!team?._id) return null;

      return {
        ...team,
        membership:
          item?.membership || (
            item?.team
              ? {
                  _id: item._id,
                  role: item.role,
                  status: item.status,
                  isActive: item.isActive,
                }
              : undefined
          ),
      };
    })
    .filter(Boolean) as Team[];
}

// ========================================
// TEAM SERVICE
// ========================================

export const teamService = {
  registerTeam: async (
    data: TeamRegistrationInput,
    logoFile?: File | null
  ): Promise<TeamRegistration> => {
    if (!logoFile) {
      const response = await API.post("/teams", data);

      if (!response.data?.success || !response.data?.team) {
        throw new Error(
          response.data?.message || "Failed to submit team registration"
        );
      }

      return response.data.team as TeamRegistration;
    }

    const formData = new FormData();

    Object.entries(data).forEach(([key, value]) => {
      if (key === "logo" && logoFile) return;
      if (typeof value === "string") {
        formData.append(key, value);
      }
    });

    if (logoFile) {
      formData.append("logo", logoFile);
    }

    const response = await API.post("/teams", formData);

    if (!response.data?.success || !response.data?.team) {
      throw new Error(
        response.data?.message || "Failed to submit team registration"
      );
    }

    return response.data.team as TeamRegistration;
  },

  getMyRegistrations: async (): Promise<TeamRegistration[]> => {
    const response = await API.get("/teams/my-registrations");
    const registrations = response.data?.registrations;

    if (!response.data?.success || !Array.isArray(registrations)) {
      throw new Error(
        response.data?.message || "Failed to fetch team registrations"
      );
    }

    return registrations as TeamRegistration[];
  },

  getPendingRegistrations: async (): Promise<TeamRegistration[]> => {
    const response = await API.get("/teams/registrations/pending");
    const registrations = response.data?.registrations;

    if (!response.data?.success || !Array.isArray(registrations)) {
      throw new Error(
        response.data?.message ||
          "Failed to fetch pending team registrations"
      );
    }

    return registrations as TeamRegistration[];
  },

  approveRegistration: async (teamId: string): Promise<void> => {
    const response = await API.patch(
      `/teams/registrations/${teamId}/approve`
    );

    if (!response.data?.success) {
      throw new Error(
        response.data?.message || "Failed to approve team registration"
      );
    }
  },

  rejectRegistration: async (
    teamId: string,
    reason: string
  ): Promise<void> => {
    const response = await API.patch(
      `/teams/registrations/${teamId}/reject`,
      { reason }
    );

    if (!response.data?.success) {
      throw new Error(
        response.data?.message || "Failed to reject team registration"
      );
    }
  },

  // Get teams belonging to the logged-in user
  getMyTeams: async (): Promise<Team[]> => {
    const response = await API.get("/teams/my-teams");

    return extractTeams(response.data);
  },

  // Get dashboard data for a selected team
  getDashboard: async (
    teamId: string
  ): Promise<TeamDashboard> => {
    if (!teamId) {
      throw new Error("Team ID is required");
    }

    const response = await API.get(
      `/teams/${teamId}/dashboard`
    );

    const payload = response.data?.dashboard;

    if (!response.data?.success || !payload) {
      throw new Error(
        response.data?.message ||
          "Failed to fetch team dashboard"
      );
    }

    return payload as TeamDashboard;
  },
};
