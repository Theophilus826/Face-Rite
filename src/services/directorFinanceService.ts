import { API } from "../features/Api";

export type PaymentStatus = "pending" | "verified" | "rejected" | "refunded";

export interface FinanceSummary {
  totalPayments: number;
  pendingPayments: number;
  verifiedPayments: number;
  rejectedPayments: number;
  refundedPayments: number;
  collectedAmount: number;
  pendingAmount: number;
}

interface PaymentParty {
  name?: string;
  email?: string;
}

export interface TournamentPayment {
  _id: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: PaymentStatus;
  transactionReference?: string | null;
  proofOfPayment?: string;
  rejectionReason?: string;
  createdAt: string;
  team?: PaymentParty | string | null;
  payer?: PaymentParty | string | null;
}

export interface TournamentFinanceResponse {
  success: boolean;
  payments: TournamentPayment[];
  summary: FinanceSummary;
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export const directorFinanceService = {
  getTournamentPayments: async (
    tournamentId: string,
    params: {
      page?: number;
      limit?: number;
      status?: PaymentStatus;
    } = {},
  ): Promise<TournamentFinanceResponse> => {
    const response = await API.get<TournamentFinanceResponse>(
      `/tournament/${tournamentId}/payments`,
      { params },
    );

    if (
      !Array.isArray(response.data.payments) ||
      !response.data.summary ||
      !response.data.pagination
    ) {
      throw new Error("The tournament finance response was invalid");
    }

    return response.data;
  },
};
