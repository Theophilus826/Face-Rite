
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

import { directorService } from "../services/directorService";

import type { TournamentStaff } from "../services/tournamentStaffService";

import DirectorAppointmentPage from "./DirectorAppointmentPage";
import DirectorDashboard from "./DirectorDashboard";

export default function DirectorDashboardEntry() {
  const [appointments, setAppointments] = useState<TournamentStaff[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let mounted = true;

    const loadAppointments = async () => {
      console.group("🏆 DIRECTOR DASHBOARD ENTRY");

      try {
        setLoading(true);
        setError(false);

        const [invitations, activeAppointments] = await Promise.all([
          directorService.getMyAppointments(),
          directorService.getMyDirectorAppointments(),
        ]);

        const pendingDirectorAppointments = invitations.filter(
          (appointment) =>
            appointment.role === "tournament_director" &&
            appointment.status === "pending"
        );

        if (mounted) {
          setAppointments([
            ...pendingDirectorAppointments,
            ...activeAppointments,
          ]);
        }

      } catch (err: any) {
        
        if (mounted) {
          setError(true);
        }

      } finally {
        if (mounted) {
          setLoading(false);
        }

        console.groupEnd();
      }
    };

    loadAppointments();

    return () => {
      mounted = false;
    };
  }, [retry]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />

          <p className="mt-5 text-sm text-slate-400">
            Checking your appointment...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-16 text-center text-white">
        <p className="text-red-400">
          Unable to verify your appointment.
        </p>

        <button
          onClick={() => setRetry((prev) => prev + 1)}
          className="mt-4 rounded-lg bg-blue-600 px-5 py-2"
        >
          Try Again
        </button>
      </div>
    );
  }

  const directorAppointments = appointments.filter(
    (appointment) =>
      appointment.role === "tournament_director"
  );

  const hasPendingAppointment = directorAppointments.some(
    (appointment) => appointment.status === "pending"
  );

  const hasAcceptedAppointment = directorAppointments.some(
    (appointment) =>
      appointment.status === "accepted" &&
      appointment.isActive === true
  );

  if (hasPendingAppointment) {
    return <DirectorAppointmentPage />;
  }

  if (hasAcceptedAppointment) {
    return <DirectorDashboard />;
  }

  return <Navigate to="/home" replace />;
}
