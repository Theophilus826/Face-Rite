
import API from "../features/Api";
import type { ManagedTournament } from "./tournamentStaffService";

export interface PublicTournament {
  _id: string;
  name: string;
  description?: string;
  status: string;
  registrationFee: number;
  currency: "NGN";
  location?: {
    country?: string;
    state?: string;
    city?: string;
    venue?: string;
    address?: string;
  };
  startDate?: string | null;
  endDate?: string | null;
  registrationOpens?: string | null;
  registrationCloses?: string | null;
  maxTeams?: number;
  maxPlayersPerTeam?: number;
  playersOnPitch?: number;
  matchDurationMinutes?: number;
  winnerPrize?: number;
  runnerUpPrize?: number;
  thirdPlacePrize?: number;
  banner?: string;
  logo?: string;
  sport?: string;
  format?: string;
}

const DEFAULT_TOURNAMENT_REGISTRATION_FEE = 15000;

export interface TournamentImportData {
  name: string;
  description?: string;
  location?: string | {
    country?: string;
    state?: string;
    city?: string;
    venue?: string;
    address?: string;
  };
  startDate?: string;
  endDate?: string;
  registrationOpens?: string;
  registrationCloses?: string;
  registrationFee?: number;
  maxTeams?: number;
  maxPlayersPerTeam?: number;
  matchDurationMinutes?: number;
  winnerPrize?: number;
  runnerUpPrize?: number;
  thirdPlacePrize?: number;
  visibility?: "public" | "private";
}

export interface TournamentImportResult {
  success: boolean;
  message: string;
  summary: {
    total: number;
    imported: number;
    failed: number;
  };
  results: {
    imported: {
      name: string;
      id: string;
    }[];
    failed: {
      row: number;
      name: string;
      reason: string;
    }[];
  };
}

export const tournamentApi = {
  mine: async () => {
    const { data } = await API.get("/tournaments/mine");
    return data.tournaments;
  },

  public: async (): Promise<PublicTournament[]> => {
    const limit = 50;
    const tournaments: PublicTournament[] = [];
    let page = 1;
    let pageCount = 1;

    while (page <= pageCount) {
      const { data } = await API.get<{
        tournaments: PublicTournament[];
        pagination?: { pages?: number };
      }>("/tournament", { params: { page, limit } });
      const batch = data.tournaments;

      if (!Array.isArray(batch)) {
        throw new Error("The tournament list response was invalid");
      }

      tournaments.push(
        ...batch.map((tournament) => {
          const registrationFee =
            tournament.registrationFee === null ||
            tournament.registrationFee === undefined
              ? DEFAULT_TOURNAMENT_REGISTRATION_FEE
              : Number(tournament.registrationFee);

          if (!Number.isFinite(registrationFee) || registrationFee < 0) {
            throw new Error(
              `Tournament "${tournament.name}" has an invalid registration fee`
            );
          }

          return { ...tournament, registrationFee };
        })
      );

      const reportedPages = Number(data.pagination?.pages);
      pageCount = Number.isFinite(reportedPages)
        ? reportedPages
        : batch.length === limit
          ? page + 1
          : page;
      page += 1;
    }

    return tournaments;
  },

  get: async (id: string) => {
    const { data } = await API.get(`/tournament/${id}/managed`);
    return data.tournament;
  },

  create: async (payload: TournamentImportData) => {
    const { data } = await API.post("/tournament", payload);
    return data.tournament;
  },

  import: async (tournaments: TournamentImportData[]) => {
    const { data } = await API.post("/tournaments/import", {
      tournaments,
    });

    return data as TournamentImportResult;
  },

  update: async (
    id: string,
    payload: Partial<TournamentImportData>,
  ) => {
    const { data } = await API.put(`/tournaments/${id}`, payload);
    return data.tournament;
  },

  publish: async (id: string): Promise<ManagedTournament> => {
    const { data } = await API.patch<{ tournament: ManagedTournament }>(
      `/tournament/${id}/publish`,
    );
    return data.tournament;
  },

  changeStatus: async (id: string, status: string) => {
    const { data } = await API.patch(`/tournament/${id}/status`, {
      status,
    });
    return data.tournament;
  },

  delete: async (id: string) => {
    await API.delete(`/tournaments/${id}`);
  },
};
