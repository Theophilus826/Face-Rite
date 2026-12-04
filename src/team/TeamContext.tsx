
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  teamService,
  type Team,
} from "../services/teamService";

interface TeamContextType {
  teams: Team[];
  selectedTeamId: string;
  selectedTeam: Team | null;
  loadingTeams: boolean;
  teamError: string;
  setSelectedTeamId: (teamId: string) => void;
  refreshTeams: () => Promise<void>;
}

const TeamContext = createContext<TeamContextType | undefined>(
  undefined
);

const STORAGE_KEY = "selectedTeamId";

export function TeamProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamIdState] = useState(
    () => localStorage.getItem(STORAGE_KEY) || ""
  );
  const [loadingTeams, setLoadingTeams] = useState(true);
  const [teamError, setTeamError] = useState("");

  const setSelectedTeamId = useCallback((teamId: string) => {
    setSelectedTeamIdState(teamId);

    if (teamId) {
      localStorage.setItem(STORAGE_KEY, teamId);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const refreshTeams = useCallback(async () => {
    try {
      setLoadingTeams(true);
      setTeamError("");

      const result = await teamService.getMyTeams();

      setTeams(result);

      setSelectedTeamIdState((currentId) => {
        const validSelection = result.some(
          (team) => team._id === currentId
        );

        const nextId = validSelection
          ? currentId
          : result[0]?._id || "";

        if (nextId) {
          localStorage.setItem(STORAGE_KEY, nextId);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }

        return nextId;
      });
    } catch (error: any) {
      console.error("Failed to load teams:", error);

      setTeamError(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to load your teams"
      );
    } finally {
      setLoadingTeams(false);
    }
  }, []);

  useEffect(() => {
    refreshTeams();
  }, [refreshTeams]);

  const selectedTeam =
    teams.find((team) => team._id === selectedTeamId) || null;

  return (
    <TeamContext.Provider
      value={{
        teams,
        selectedTeamId,
        selectedTeam,
        loadingTeams,
        teamError,
        setSelectedTeamId,
        refreshTeams,
      }}
    >
      {children}
    </TeamContext.Provider>
  );
}

export function useTeam() {
  const context = useContext(TeamContext);

  if (!context) {
    throw new Error(
      "useTeam must be used inside a TeamProvider"
    );
  }

  return context;
}
