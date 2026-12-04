import axios from "axios";
const tokenKey = import.meta.env.VITE_AUTH_TOKEN_KEY || "token";
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "",
  headers: { "Content-Type": "application/json" },
});
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(tokenKey);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export function getApiError(error: unknown): string {
  if (axios.isAxiosError(error))
    return error.response?.data?.message || error.message || "Request failed";
  return error instanceof Error ? error.message : "Something went wrong";
}
