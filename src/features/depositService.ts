
import API from "./Api";

// Types
export interface DepositPayload {
  amount: number;
}

export interface Deposit {
  _id: string;
  user: string;
  amount: number;
  expectedAmount: number;
  creditedCoins?: number;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  reference: string;
  transactionReference?: string;
  currency?: "NGN";
  method?: "paystack";
  authorizationUrl?: string;
  accessCode?: string;
  createdAt?: string;
  paidAt?: string | null;
}

export interface DepositResponse {
  success?: boolean;
  deposit?: Deposit;
  coins?: number;
  creditedCoins?: number;
  authorizationUrl?: string;
  accessCode?: string;
  reference?: string;
  message?: string;
  [key: string]: unknown;
}

export interface ConfirmDepositPayload {
  reference: string;
}

// Generate Paystack payment
export const generateDepositAccount = async (
  payload: DepositPayload
): Promise<DepositResponse> => {
  const response = await API.post<DepositResponse>(
    "/wallet/deposit-account",
    payload
  );

  return response.data;
};

// Verify Paystack payment
export const confirmDeposit = async (
  payload: ConfirmDepositPayload
): Promise<DepositResponse> => {
  const response = await API.post<DepositResponse>(
    "/wallet/confirm",
    payload
  );

  return response.data;
};

// Get deposit history
export const getDepositHistory = async (): Promise<Deposit[]> => {
  const response = await API.get<{
    success: boolean;
    deposits: Deposit[];
  }>("/wallet/deposit-history");

  if (!Array.isArray(response.data.deposits)) {
    throw new Error("The deposit history response was invalid");
  }

  return response.data.deposits;
};

// Get wallet balance
export const getWalletBalance = async (): Promise<{ coins: number }> => {
  const response = await API.get<{ coins: number }>("/wallet/balance");

  if (!Number.isFinite(response.data.coins)) {
    throw new Error("The wallet balance response was invalid");
  }

  return response.data;
};
