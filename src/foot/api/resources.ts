import { api } from "./client";
import { endpoints } from "./endpoints";
// These generic calls deliberately expose the mounted resources without assuming undocumented controller routes.
export const resourceApi = {
  teams: (params?: object) => api.get(endpoints.teams.root, { params }),
  matches: (params?: object) => api.get(endpoints.matches.root, { params }),
  payments: (params?: object) => api.get(endpoints.payments.root, { params }),
};