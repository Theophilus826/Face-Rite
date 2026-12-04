
import API from "../features/Api";
import type { AxiosResponse } from "axios";

const BASE_URL = "/tournament";

/* =====================================================
   TYPES
===================================================== */

export interface StaffUser {
  _id: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email?: string;
  avatar?: string;
}

export interface ManagedTournament {
  _id: string;
  name: string;
  status?: string;
  published?: boolean;
}

/**
 * Backend-supported tournament staff roles.
 * Import RoleValue in components that need to assign or display roles.
 */
export type RoleValue =
  | "chairman"
  | "tournament_director"
  | "general_secretary"
  | "technical_director"
  | "competition_coordinator"
  | "head_of_referees"
  | "head_of_discipline"
  | "finance_manager"
  | "sponsorship_manager"
  | "logistics_manager"
  | "media_manager"
  | "security_coordinator"
  | "medical_coordinator"
  | "protocol_officer"
  | "welfare_officer";

export type AppointmentStatus =
  | "pending"
  | "accepted"
  | "declined";


export interface DirectorAppointment extends TournamentStaff {
  role: "tournament_director";
  status: AppointmentStatus;
  isActive: boolean;
  tournament:
    | string
    | {
        _id: string;
        name: string;
        slug?: string;
        description?: string;
        startDate?: string | null;
        endDate?: string | null;
        status?: string;
        location?: {
          country?: string;
          state?: string;
          city?: string;
          venue?: string;
          address?: string;
        };
        registrationFee?: number;
        currency?: string;
        maxTeams?: number;
        banner?: string;
        logo?: string;
      };
}

export interface DirectorAppointmentsResponse {
  success: boolean;
  data: DirectorAppointment[];
}

export interface TournamentStaff {
  _id: string;

  tournament:
    | string
    | {
        _id: string;
        name?: string;
      };

  user: StaffUser | string;

  role: RoleValue;

  permissions: string[];

  status: AppointmentStatus;

  acceptedAt?: string | null;
  declinedAt?: string | null;

  assignedBy?: StaffUser | string;
  assignedAt?: string;

  isActive: boolean;

  updatedBy?: StaffUser | string;
  deactivatedBy?: StaffUser | string;
  deactivatedAt?: string | null;

  createdAt?: string;
  updatedAt?: string;
}

export interface StaffQueryParams {
  active?: boolean;
  role?: RoleValue;
  status?: AppointmentStatus;
  page?: number;
  limit?: number;
}

export interface AppointStaffData {
  userId: string;
  role: RoleValue;
  permissions?: string[];
}

export interface UpdateStaffData {
  role?: RoleValue;
  permissions?: string[];
}

export interface StaffPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Supports the response shapes currently handled by the frontend.
 * Adjust this interface if your backend returns a different structure.
 */
export interface StaffApiResponse {
  success?: boolean;
  message?: string;

  data?:
    | TournamentStaff[]
    | TournamentStaff
    | {
        staff?: TournamentStaff[];
        results?: TournamentStaff[];
        data?: TournamentStaff[];
      };

  staff?: TournamentStaff[];
  results?: TournamentStaff[];

  pagination?: StaffPagination;
}

export interface AppointmentResponse {
  success?: boolean;
  message?: string;
  data?: TournamentStaff;
}

export interface RespondToAppointmentData {
  decision: "accepted" | "declined";
}

/* =====================================================
   TOURNAMENT STAFF API
===================================================== */

export const tournamentStaffService = {
  /**
   * Get tournaments the current user can manage staff for.
   */
  getManagedTournaments: (): Promise<
    AxiosResponse<{ tournaments: ManagedTournament[] }>
  > => API.get(`${BASE_URL}/my/managed`),

  /**
   * Get all staff members assigned to a tournament.
   */
  getAll: (
    tournamentId: string,
    params: StaffQueryParams = {}
  ): Promise<AxiosResponse<StaffApiResponse>> =>
    API.get(`${BASE_URL}/${tournamentId}/staff`, {
      params,
    }),

  /**
   * Get a specific staff appointment.
   */
  getById: (
    tournamentId: string,
    staffId: string
  ): Promise<AxiosResponse<AppointmentResponse>> =>
    API.get(`${BASE_URL}/${tournamentId}/staff/${staffId}`),

  /**
   * Appoint a user to a tournament staff role.
   */
  appoint: (
    tournamentId: string,
    data: AppointStaffData
  ): Promise<AxiosResponse<AppointmentResponse>> =>
    API.post(`${BASE_URL}/${tournamentId}/staff`, data),

  /**
   * Update a staff member's role or permissions.
   */
  update: (
    tournamentId: string,
    staffId: string,
    data: UpdateStaffData
  ): Promise<AxiosResponse<AppointmentResponse>> =>
    API.patch(
      `${BASE_URL}/${tournamentId}/staff/${staffId}`,
      data
    ),

  /**
   * Deactivate a staff appointment.
   */
  deactivate: (
    tournamentId: string,
    staffId: string
  ): Promise<AxiosResponse<AppointmentResponse>> =>
    API.patch(
      `${BASE_URL}/${tournamentId}/staff/${staffId}/deactivate`
    ),

  /**
   * Reactivate a previously deactivated staff appointment.
   */
  reactivate: (
    tournamentId: string,
    staffId: string
  ): Promise<AxiosResponse<AppointmentResponse>> =>
    API.patch(
      `${BASE_URL}/${tournamentId}/staff/${staffId}/reactivate`
    ),

  /**
   * Get the appointment history for a tournament.
   */
  getHistory: (
    tournamentId: string
  ): Promise<AxiosResponse<StaffApiResponse>> =>
    API.get(`${BASE_URL}/${tournamentId}/staff/history`),

  /* ================================================
     USER APPOINTMENTS
  ================================================ */

  /**
   * Get staff invitations for the logged-in user.
   */
  getMyAppointments: (): Promise<
    AxiosResponse<StaffApiResponse>
  > => API.get(`${BASE_URL}/staff/my-appointments`),

  getMyDirectorAppointments: (): Promise<
  AxiosResponse<DirectorAppointmentsResponse>
> =>
  API.get(`${BASE_URL}/staff/my-director-appointments`),

  /**
   * Accept or decline a staff invitation.
   */
  respondToAppointment: (
    staffId: string,
    data: RespondToAppointmentData
  ): Promise<AxiosResponse<AppointmentResponse>> =>
    API.patch(`${BASE_URL}/staff/${staffId}/respond`, data),
};

