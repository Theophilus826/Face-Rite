
import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedTeamRoute from "../team/ProtectedTeamRoute";
import TeamLayout from "../team/layouts/TeamLayout";
import TeamDashboard from "../team/TeamDashboard";
import PlayerManagement from "../team/PlayerManagement";
import TeamRegistration from "../team/TeamRegistration";
import TeamCompetitions from "../team/TeamCompetitions";
import { TeamProvider } from "../team/TeamContext";

export default function TeamRoutes() {
  return (
    <TeamProvider>
      <Routes>
        {/* Protect all team routes */}
        <Route element={<ProtectedTeamRoute />}>
          <Route path="/" element={<TeamLayout />}>

            {/* Default team route */}
            <Route
              index
              element={<Navigate to="/team/dashboard" replace />}
            />

            {/* Dashboard */}
            <Route
              path="dashboard"
              element={<TeamDashboard />}
            />

            <Route
              path="register"
              element={<TeamRegistration />}
            />

            {/* Unified player management */}
            <Route
              path="players"
              element={<PlayerManagement />}
            />

            <Route
              path="tournaments"
              element={<TeamCompetitions />}
            />

            {/* Redirect old player URLs */}
            <Route
              path="players/new"
              element={<Navigate to="/team/players" replace />}
            />

            <Route
              path="players/:playerId"
              element={<Navigate to="/team/players" replace />}
            />

            <Route
              path="players/:playerId/edit"
              element={<Navigate to="/team/players" replace />}
            />

          </Route>
        </Route>
      </Routes>
    </TeamProvider>
  );
}
