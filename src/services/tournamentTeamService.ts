
import { API } from "../features/Api";
import type { PublicTournament } from "./tournaments";

export interface TournamentTeam {
  _id?: string;
  id?: string;
  teamId?: string;
  name?: string;
  teamName?: string;
  captainName?: string;
  status?: string;
  approvalStatus?: string;
  captain?: {
    name?: string;
    fullName?: string;
    email?: string;
  } | null | string;
  team?: {
    name?: string;
    teamName?: string;
  } | null;
  members?: unknown[];
  players?: unknown[];
  createdAt?: string;
  [key: string]: unknown;
}

export interface TournamentTeamsPage {
  teams: TournamentTeam[];
  pagination: {
    total: number;
    page: number;
    pages: number;
    limit: number;
  };
}

export interface ClubTournamentRegistration {
  _id: string;
  status: "pending" | "approved" | "rejected" | "withdrawn";
  paymentStatus: string;
  rejectionReason?: string;
  createdAt: string;
  tournament: PublicTournament | null;
}

export interface ClubRegistrationPayload {
  playerIds: string[];
  captainPhone: string;
}

export interface ClubRegistrationResult {
  success: boolean;
  message: string;
  coinsCharged: number;
  coinBalance: number;
}

export interface ClubWithdrawalResult {
  success: boolean;
  message: string;
  coinsRefunded: number;
}

function extractTeams(response: unknown): TournamentTeam[] {
  const result = response as {
    data?: unknown;
    teams?: unknown;
    results?: unknown;
  };

  const candidates = [
    result?.data,
    result?.teams,
    result?.results,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate as TournamentTeam[];
    }

    if (candidate && typeof candidate === "object") {
      const nested = candidate as {
        teams?: unknown;
        results?: unknown;
        data?: unknown;
      };

      if (Array.isArray(nested.teams)) {
        return nested.teams as TournamentTeam[];
      }

      if (Array.isArray(nested.results)) {
        return nested.results as TournamentTeam[];
      }

      if (Array.isArray(nested.data)) {
        return nested.data as TournamentTeam[];
      }
    }
  }

  return [];
}

export const tournamentTeamService = {
  getClubRegistrations: async (
    teamId: string
  ): Promise<ClubTournamentRegistration[]> => {
    const response = await API.get<{
      registrations: ClubTournamentRegistration[];
    }>(
      `/tournament/teams/clubs/${teamId}/registrations`
    );

    if (!Array.isArray(response.data.registrations)) {
      throw new Error("The team registration history response was invalid");
    }

    return response.data.registrations;
  },

  registerClubTeam: async (
    tournamentId: string,
    teamId: string,
    payload: ClubRegistrationPayload
  ): Promise<ClubRegistrationResult> => {
    const response = await API.post<ClubRegistrationResult>(
      `/tournament/teams/${tournamentId}/clubs/${teamId}/register`,
      payload
    );
    return response.data;
  },

  withdrawClubRegistration: async (
    teamId: string,
    tournamentId: string
  ): Promise<ClubWithdrawalResult> => {
    const response = await API.patch<ClubWithdrawalResult>(
      `/tournament/teams/clubs/${teamId}/${tournamentId}/withdraw`
    );
    return response.data;
  },

  getCoinBalance: async (): Promise<number> => {
    const response = await API.get<{ coins: number }>("/coins/balance");
    const balance = Number(response.data.coins);

    if (!Number.isFinite(balance)) {
      throw new Error("The wallet balance response was invalid");
    }

    return balance;
  },

  getTournamentTeams: async (tournamentId: string) => {
    const response = await API.get(
      `/tournament/teams/${tournamentId}/teams`
    );

    return extractTeams(response.data);
  },

  getTournamentTeamsPage: async (
    tournamentId: string,
    params: { page?: number; limit?: number } = {},
  ): Promise<TournamentTeamsPage> => {
    const response = await API.get<TournamentTeamsPage>(
      `/tournament/teams/${tournamentId}/teams`,
      { params },
    );

    if (
      !Array.isArray(response.data.teams) ||
      !response.data.pagination
    ) {
      throw new Error("The tournament teams response was invalid");
    }

    return response.data;
  },

  getTournamentTeamById: async (
    tournamentId: string,
    teamId: string
  ) => {
    const response = await API.get(
      `/tournament/teams/${tournamentId}/teams/${teamId}`
    );

    return response.data;
  },

  approveTournamentTeam: async (
    tournamentId: string,
    teamId: string
  ) => {
    const response = await API.patch(
      `/tournament/teams/${tournamentId}/teams/${teamId}/approve`
    );

    return response.data;
  },

  rejectTournamentTeam: async (
    tournamentId: string,
    teamId: string
  ) => {
    const response = await API.patch(
      `/tournament/teams/${tournamentId}/teams/${teamId}/reject`
    );

    return response.data;
  },

  removeTournamentTeam: async (
    tournamentId: string,
    teamId: string
  ) => {
    const response = await API.delete(
      `/tournament/teams/${tournamentId}/teams/${teamId}`
    );

    return response.data;
  },
};
