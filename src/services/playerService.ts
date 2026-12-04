
import { API } from "../features/Api";

// ========================================
// TYPES
// ========================================

export interface RegisteredUser {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  avatar?: string | null;
  isVerified?: boolean;
}

export interface Player {
  _id: string;
  user: RegisteredUser | string | null;
  fullName: string;
  phone?: string;
  dateOfBirth?: string | null;
  jerseyNumber?: number | null;
  position:
    | "goalkeeper"
    | "defender"
    | "midfielder"
    | "forward"
    | "utility";
  team: string | {
    _id: string;
    name: string;
    nickname?: string;
    logo?: string;
  };
  registrationNumber?: string;
  registrationStatus: "active" | "suspended" | "inactive";
  registeredBy?: RegisteredUser | string;
  photo?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  count?: number;
  total?: number;
  page?: number;
  pages?: number;
  users?: T[];
  players?: T[];
  player?: T;
}

// ========================================
// SEARCH REGISTERED USERS
// ========================================

export const searchRegisteredUsers = async (
  teamId: string,
  search: string
): Promise<RegisteredUser[]> => {
  const response = await API.get<ApiResponse<RegisteredUser>>(
    `/player/${teamId}/players/search-users`,
    {
      params: { search },
    }
  );

  return response.data.users || [];
};

// ========================================
// REGISTER PLAYER
// ========================================

export interface RegisterPlayerData {
  userId: string;
  dateOfBirth?: string | null;
  jerseyNumber?: number | null;
  position?: Player["position"];
  photo?: string;
  registrationNumber?: string;
}

export const registerPlayer = async (
  teamId: string,
  data: RegisterPlayerData
): Promise<Player> => {
  const response = await API.post<ApiResponse<Player>>(
    `/player/${teamId}/players`,
    data
  );

  if (!response.data.player) {
    throw new Error(
      response.data.message || "Player registration failed"
    );
  }

  return response.data.player;
};

// ========================================
// GET TEAM PLAYERS
// ========================================

export interface GetPlayersParams {
  search?: string;
  position?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export const getTeamPlayers = async (
  teamId: string,
  params?: GetPlayersParams
) => {
  const response = await API.get<ApiResponse<Player>>(
    `/player/${teamId}/players`,
    { params }
  );

  return response.data;
};

// ========================================
// GET PLAYER BY ID
// ========================================

export const getPlayerById = async (
  teamId: string,
  playerId: string
): Promise<Player> => {
  const response = await API.get<ApiResponse<Player>>(
    `/player/${teamId}/players/${playerId}`
  );

  if (!response.data.player) {
    throw new Error("Player not found");
  }

  return response.data.player;
};

// ========================================
// UPDATE PLAYER
// ========================================

export const updatePlayer = async (
  teamId: string,
  playerId: string,
  data: Partial<RegisterPlayerData>
): Promise<Player> => {
  const response = await API.put<ApiResponse<Player>>(
    `/player/${teamId}/players/${playerId}`,
    data
  );

  if (!response.data.player) {
    throw new Error(
      response.data.message || "Player update failed"
    );
  }

  return response.data.player;
};

// ========================================
// UPDATE PLAYER STATUS
// ========================================

export const updatePlayerStatus = async (
  teamId: string,
  playerId: string,
  registrationStatus: Player["registrationStatus"]
): Promise<Player> => {
  const response = await API.patch<ApiResponse<Player>>(
    `/player/${teamId}/players/${playerId}/status`,
    { registrationStatus }
  );

  if (!response.data.player) {
    throw new Error("Failed to update player status");
  }

  return response.data.player;
};

// ========================================
// DEACTIVATE PLAYER
// ========================================

export const deletePlayer = async (
  teamId: string,
  playerId: string
): Promise<void> => {
  await API.delete(`/player/${teamId}/players/${playerId}`);
};
