// Keep route strings here aligned with your Express router declarations.
export const endpoints = {
  tournaments: {
    create: "/api/tournament",
    mine: "/api/tournament/my",
    publicList: "/api/tournament/public",
    publicDetail: (id: string) => `/api/tournament/public/${id}`,
    update: (id: string) => `/api/tournament/${id}`,
    publish: (id: string) => `/api/tournament/${id}/publish`,
    status: (id: string) => `/api/tournament/${id}/status`,
    remove: (id: string) => `/api/tournament/${id}`,
  },
  teams: {
    root: "/api/tournament/teams",
    byTournament: (id: string) => `/api/tournament/teams/${id}`,
  },
  matches: {
    root: "/api/tournament/matches",
    byTournament: (id: string) => `/api/tournament/matches/${id}`,
  },
  payments: {
    root: "/api/tournament/payments",
    byTournament: (id: string) => `/api/tournament/payments/${id}`,
  },
} as const;