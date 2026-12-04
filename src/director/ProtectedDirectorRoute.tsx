
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

import type { RootState } from "../app/store";
import { directorService } from "../services/directorService";

type AccessStatus = "loading" | "allowed" | "denied" | "error";

export default function ProtectedDirectorRoute() {
  const token = useSelector(
    (state: RootState) => state.auth.token
  );

  const [status, setStatus] = useState<AccessStatus>("loading");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let mounted = true;

    const verifyAccess = async () => {
      console.group("🔐 DIRECTOR ACCESS VERIFICATION");

      console.log("Token exists:", !!token);
      console.log("Retry count:", retry);

      if (!token) {
        console.error("❌ No authentication token found");

        setStatus("denied");
        console.groupEnd();
        return;
      }

      setStatus("loading");

      try {
        console.log("📡 Fetching director appointments...");

        const [appointments, directorAppointments] =
          await Promise.all([
            directorService.getMyAppointments(),
            directorService.getMyDirectorAppointments(),
          ]);

        console.log("📋 General appointments:", appointments);
        console.log(
          "📋 Director appointments:",
          directorAppointments
        );

        console.log(
          "General appointments type:",
          Array.isArray(appointments)
        );

        console.log(
          "Director appointments type:",
          Array.isArray(directorAppointments)
        );

        const hasPendingAppointment = appointments.some(
          (appointment) => {
            const matches =
              appointment.role === "tournament_director" &&
              appointment.status === "pending";

            console.log("Checking general appointment:", {
              id: appointment._id,
              role: appointment.role,
              status: appointment.status,
              matches,
            });

            return matches;
          }
        );

        const hasAcceptedAppointment =
          directorAppointments.some((appointment) => {
            const matches =
              appointment.role === "tournament_director" &&
              appointment.status === "accepted" &&
              appointment.isActive === true;

            console.log("Checking director appointment:", {
              id: appointment._id,
              role: appointment.role,
              status: appointment.status,
              isActive: appointment.isActive,
              matches,
            });

            return matches;
          });

        console.log("Pending appointment:", hasPendingAppointment);
        console.log("Accepted appointment:", hasAcceptedAppointment);

        const allowed =
          hasPendingAppointment || hasAcceptedAppointment;

        console.log(
          allowed
            ? "✅ DIRECTOR ACCESS GRANTED"
            : "❌ DIRECTOR ACCESS DENIED"
        );

        if (mounted) {
          setStatus(allowed ? "allowed" : "denied");
        }
      } catch (error: any) {
        console.error("❌ DIRECTOR ACCESS API ERROR");

        console.error("Full error:", error);
        console.error("Error message:", error?.message);
        console.error("HTTP status:", error?.response?.status);
        console.error("Response data:", error?.response?.data);
        console.error("Request URL:", error?.config?.url);
        console.error("Request method:", error?.config?.method);

        if (mounted) {
          setStatus("error");
        }
      } finally {
        console.groupEnd();
      }
    };

    verifyAccess();

    return () => {
      mounted = false;
    };
  }, [token, retry]);

  if (!token || status === "denied") {
    console.warn("🚫 Redirecting user to /home");
    return <Navigate to="/home" replace />;
  }

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />

          <h2 className="mt-5 text-lg font-semibold">
            Verifying Director Access
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Please wait while we verify your permissions.
          </p>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
          <h2 className="text-xl font-bold">
            Unable to Verify Access
          </h2>

          <p className="mt-3 text-sm text-slate-400">
            We couldn't verify your Tournament Director permissions.
            Please check your connection and try again.
          </p>

          <button
            onClick={() => setRetry((prev) => prev + 1)}
            className="mt-7 w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Try Again
          </button>

          <button
            onClick={() => window.location.assign("/home")}
            className="mt-3 w-full rounded-xl border border-slate-700 px-5 py-3 text-slate-300"
          >
            Return Home
          </button>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
