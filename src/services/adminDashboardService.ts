
import API from "../features/Api";

const BASE_URL = "/tournament";

export interface DashboardStats {
  totalTournaments: number;
  publishedTournaments: number;
  draftTournaments: number;
  activeTournaments: number;
  completedTournaments: number;
  totalTeams: number;
  approvedTeams: number;
  totalMatches: number;
  completedMatches: number;
  upcomingMatches: number;
  totalStaff: number;
}

export interface AdminDashboardData {
  tournaments: {
    total: number;
    published: number;
    drafts: number;
    active: number;
    completed: number;
  };
  teams: {
    total: number;
    approved: number;
  };
  matches: {
    total: number;
    completed: number;
    upcoming: number;
  };
  staff: {
    total: number;
  };
}

export const tournamentService = {
  getAdminDashboard: async (): Promise<AdminDashboardData> => {
    const response = await API.get(`${BASE_URL}/dashboard`);

    return response.data.data;
  },
};

export const adminDashboardService = {
  getOverview: async (): Promise<AdminDashboardData> => {
    const response = await API.get(`${BASE_URL}/dashboard`);

    return response.data.data;
  },
};
