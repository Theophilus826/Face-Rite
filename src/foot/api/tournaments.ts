import { api } from "./client";
import { endpoints } from "./endpoints";
import type { Tournament } from "../types";
export const tournamentApi = {
  async mine(): Promise<Tournament[]> {
    const { data } = await api.get(endpoints.tournaments.mine);
    return data.tournaments || data.data || [];
  },
  async publicList(params: Record<string, string | number> = {}): Promise<Tournament[]> {
    const { data } = await api.get(endpoints.tournaments.publicList, { params });
    return data.tournaments || data.data || [];
  },
  async publicDetail(id: string): Promise<Tournament> {
    const { data } = await api.get(endpoints.tournaments.publicDetail(id));
    return data.tournament || data.data;
  },
  async create(payload: Partial<Tournament>): Promise<Tournament> {
    const { data } = await api.post(endpoints.tournaments.create, payload);
    return data.tournament;
  },
  async update(id: string, payload: Partial<Tournament>): Promise<Tournament> {
    const { data } = await api.put(endpoints.tournaments.update(id), payload);
    return data.tournament;
  },
  async publish(id: string): Promise<void> { await api.patch(endpoints.tournaments.publish(id)); },
  async setStatus(id: string, status: string): Promise<void> { await api.patch(endpoints.tournaments.status(id), { status }); },
  async remove(id: string): Promise<void> { await api.delete(endpoints.tournaments.remove(id)); },
};