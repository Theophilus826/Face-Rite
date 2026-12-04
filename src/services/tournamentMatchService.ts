
import API from "../features/Api";

const BASE_URL = "/tournament/matches";

export type MatchRound =
  | "preliminary"
  | "round_of_16"
  | "quarter_final"
  | "semi_final"
  | "third_place"
  | "final";

export interface MatchParams {
  round?: MatchRound;
  status?: string;
  page?: number;
  limit?: number;
}

export interface MatchTeam {
  _id?: string;
  teamName?: string;
  teamLogo?: string;
}

export interface MatchOfficial {
  name?: string;
  email?: string;
}

export interface TournamentMatch {
  _id: string;
  matchNumber: number;
  round: MatchRound;
  homeTeam?: MatchTeam | string | null;
  awayTeam?: MatchTeam | string | null;
  winner?: MatchTeam | string | null;
  referee?: MatchOfficial | string | null;
  venue?: string;
  scheduledAt?: string | null;
  completedAt?: string | null;
  durationMinutes?: number;
  status: string;
  isBye?: boolean;
  homeScore?: number;
  awayScore?: number;
  penalties?: {
    homeScore?: number | null;
    awayScore?: number | null;
  };
  homeYellowCards?: number;
  awayYellowCards?: number;
  homeRedCards?: number;
  awayRedCards?: number;
  matchReport?: string;
}

export interface TournamentMatchesResponse {
  success: boolean;
  count: number;
  total: number;
  page: number;
  pages: number;
  data: TournamentMatch[];
}

export interface CreateMatchData {
  matchNumber: number;
  round: MatchRound;
  homeTeam?: string;
  awayTeam?: string;
  venue?: string;
  scheduledAt?: string;
  durationMinutes?: number;
  isBye?: boolean;
}

export interface UpdateMatchData {
  venue?: string;
  scheduledAt?: string;
  durationMinutes?: number;
}

export interface SubmitResultData {
  homeScore: number;
  awayScore: number;
  penalties?: {
    homeScore: number;
    awayScore: number;
  };
  homeYellowCards?: number;
  awayYellowCards?: number;
  homeRedCards?: number;
  awayRedCards?: number;
  matchReport?: string;
}

export interface PostponeMatchData {
  scheduledAt?: string;
  adminNotes?: string;
}

export interface MatchResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const tournamentMatchService = {
  getMatches: (tournamentId: string, params?: MatchParams) =>
    API.get<TournamentMatchesResponse>(
      `${BASE_URL}/${tournamentId}/matches`,
      { params }
    ),

  getMatchById: (tournamentId: string, matchId: string) =>
    API.get(`${BASE_URL}/${tournamentId}/matches/${matchId}`),

  createMatch: (tournamentId: string, data: CreateMatchData) =>
    API.post(`${BASE_URL}/${tournamentId}/matches`, data),

  updateMatch: (
    tournamentId: string,
    matchId: string,
    data: UpdateMatchData
  ) =>
    API.patch(
      `${BASE_URL}/${tournamentId}/matches/${matchId}`,
      data
    ),

  startMatch: (tournamentId: string, matchId: string) =>
    API.patch(
      `${BASE_URL}/${tournamentId}/matches/${matchId}/start`
    ),

  submitResult: (
    tournamentId: string,
    matchId: string,
    data: SubmitResultData
  ) =>
    API.patch(
      `${BASE_URL}/${tournamentId}/matches/${matchId}/result`,
      data
    ),

  approveResult: (tournamentId: string, matchId: string) =>
    API.patch(
      `${BASE_URL}/${tournamentId}/matches/${matchId}/approve-result`
    ),

  assignReferee: (
    tournamentId: string,
    matchId: string,
    refereeId: string
  ) =>
    API.patch(
      `${BASE_URL}/${tournamentId}/matches/${matchId}/assign-referee`,
      { refereeId }
    ),

  postponeMatch: (
    tournamentId: string,
    matchId: string,
    data: PostponeMatchData
  ) =>
    API.patch(
      `${BASE_URL}/${tournamentId}/matches/${matchId}/postpone`,
      data
    ),

  cancelMatch: (
    tournamentId: string,
    matchId: string,
    adminNotes: string
  ) =>
    API.patch(
      `${BASE_URL}/${tournamentId}/matches/${matchId}/cancel`,
      { adminNotes }
    ),

  deleteMatch: (tournamentId: string, matchId: string) =>
    API.delete(
      `${BASE_URL}/${tournamentId}/matches/${matchId}`
    ),
};

export default tournamentMatchService;
