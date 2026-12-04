
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

import type { RootState } from "../app/store";
import { useTeam } from "./TeamContext";

const ProtectedTeamRoute = () => {
  const location = useLocation();

  const { user, token, isLoading } = useSelector(
    (state: RootState) => state.auth
  );
  const { teams, loadingTeams } = useTeam();

  if (isLoading || loadingTeams) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />

          <h2 className="mt-5 text-lg font-semibold">
            Verifying Team Access
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Please wait while we verify your team membership.
          </p>
        </div>
      </div>
    );
  }

  if (!token || !user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  const isRegistrationRoute =
    location.pathname.replace(/\/+$/, "") === "/team/register";

  if (!isRegistrationRoute && teams.length === 0) {
    return <Navigate to="/team/register" replace />;
  }

  return <Outlet />;
};

export default ProtectedTeamRoute;
