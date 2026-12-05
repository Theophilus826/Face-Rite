import API from "../features/Api";

export interface PlayerTransfer {
  _id: string;
  player: any;
  fromTeam: any;
  toTeam: any;
  requestedBy: any;
  requesterRole: "manager" | "coach";
  reason?: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  reviewedBy?: any;
  reviewedAt?: string;
  decisionReason?: string;
  completedAt?: string;
  createdAt: string;
}

export const playerTransferService = {
  prefix: "/transfer/player",

  requestTransfer: async (data: {
    playerId: string;
    toTeamId: string;
    reason?: string;
  }) => {
    const response = await API.post(
      "/transfer/player/request",
      data
    );

    return response.data;
  },

  getDirectorTransfers: async (status?: string) => {
    const response = await API.get(
      "/transfer/player/director",
      { params: { status } }
    );

    return response.data;
  },

  getTeamTransfers: async (teamId: string) => {
    const response = await API.get(
      `/transfer/player/team/${teamId}`
    );

    return response.data;
  },

  approveTransfer: async (
    transferId: string,
    reason?: string
  ) => {
    const response = await API.patch(
      `/transfer/player/${transferId}/approve`,
      { reason }
    );

    return response.data;
  },

  rejectTransfer: async (
    transferId: string,
    reason: string
  ) => {
    const response = await API.patch(
      `/transfer/player/${transferId}/reject`,
      { reason }
    );

    return response.data;
  },

  cancelTransfer: async (transferId: string) => {
    const response = await API.patch(
      `/transfer/player/${transferId}/cancel`
    );

    return response.data;
  },

  getPlayerTransferHistory: async (
    playerId: string
  ) => {
    const response = await API.get(
      `/transfer/player/player/${playerId}/history`
    );

    return response.data;
  },
};
