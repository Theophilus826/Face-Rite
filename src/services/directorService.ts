import { tournamentStaffService } from "./tournamentStaffService";
import { tournamentApi } from "./tournaments";

import type {
  ManagedTournament,
  TournamentStaff,
  DirectorAppointment,
  StaffApiResponse,
} from "./tournamentStaffService";

/* =====================================================
   RESPONSE HELPERS
===================================================== */

/**
 * Extract staff records from supported API response formats.
 */
function extractStaff(response: StaffApiResponse): TournamentStaff[] {
  const data = response.data;

  if (Array.isArray(data)) {
    return data;
  }

  if (!data || typeof data !== "object") {
    return response.staff ?? response.results ?? [];
  }

  if ("staff" in data && Array.isArray(data.staff)) {
    return data.staff;
  }

  if ("results" in data && Array.isArray(data.results)) {
    return data.results;
  }

  if ("data" in data && Array.isArray(data.data)) {
    return data.data;
  }

  return response.staff ?? response.results ?? [];
}

/**
 * Extract tournament records from supported API response formats.
 */
function extractTournaments(response: unknown): ManagedTournament[] {
  if (!response || typeof response !== "object") {
    return [];
  }

  if (!("data" in response)) {
    return [];
  }

  const data = response.data;

  if (Array.isArray(data)) {
    return data as ManagedTournament[];
  }

  if (!data || typeof data !== "object") {
    return [];
  }

  if ("tournaments" in data && Array.isArray(data.tournaments)) {
    return data.tournaments as ManagedTournament[];
  }

  if ("results" in data && Array.isArray(data.results)) {
    return data.results as ManagedTournament[];
  }

  if ("data" in data && Array.isArray(data.data)) {
    return data.data as ManagedTournament[];
  }

  return [];
}

/* =====================================================
   DIRECTOR SERVICE
===================================================== */

export const directorService = {
  /**
   * Get all staff appointments for the logged-in user.
   */
  getMyAppointments: async (): Promise<TournamentStaff[]> => {
    const response = await tournamentStaffService.getMyAppointments();

    return extractStaff(response.data);
  },

  /**
   * Get tournament director appointments for the logged-in user.
   */

  getMyDirectorAppointments: async (): Promise<DirectorAppointment[]> => {
    const response = await tournamentStaffService.getMyDirectorAppointments();

    const appointments = response.data?.data;

    if (!Array.isArray(appointments)) {
      throw new Error("Invalid director appointments response");
    }

    return appointments;
  },

  /**
   * Get tournaments assigned to the logged-in director.
   */
  getMyTournaments: async (): Promise<ManagedTournament[]> => {
    const response = await tournamentStaffService.getManagedTournaments();

    return extractTournaments(response);
  },

  /**
   * Get a specific tournament.
   */
  getTournament: async (tournamentId: string) => {
    return tournamentApi.get(tournamentId);
  },

  /**
   * Get all committee members for a tournament.
   */
  getCommittee: async (tournamentId: string): Promise<TournamentStaff[]> => {
    const response = await tournamentStaffService.getAll(tournamentId);

    return extractStaff(response.data);
  },

  /**
   * Accept or decline a tournament staff appointment.
   */

  respondToAppointment: async (
    staffId: string,
    decision: "accepted" | "declined",
  ) => {
    console.group("🏆 RESPOND TO DIRECTOR APPOINTMENT");

    try {
      console.log("Staff ID:", staffId);
      console.log("Decision:", decision);

      const response = await tournamentStaffService.respondToAppointment(
        staffId,
        { decision },
      );

      console.log("✅ Backend response:", response);
      console.groupEnd();

      return response;
    } catch (error: any) {
      console.error("❌ Appointment response failed");
      console.error("Error:", error);
      console.error("HTTP status:", error?.response?.status);
      console.error("Backend message:", error?.response?.data);
      console.groupEnd();

      throw error;
    }
  },

  /**
   * Update tournament status.
   */
  updateTournamentStatus: async (tournamentId: string, status: string) => {
    return tournamentApi.changeStatus(tournamentId, status);
  },

  /**
   * Publish a tournament and open team registration.
   */
  publishTournament: async (tournamentId: string) => {
    return tournamentApi.publish(tournamentId);
  },
};
