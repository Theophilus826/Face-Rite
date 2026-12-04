
import { useCallback, useEffect, useState } from "react";

import {
  adminDashboardService,
  
} from "../services/adminDashboardService";

// ============================================
// HELPERS
// ============================================

interface DashboardStats {
  tournaments: {
    total: number;
    published: number;
    drafts: number;
    active: number;
    completed: number;
  };
  teams: {
    total: number;
    approved: number;
  };
  matches: {
    total: number;
    completed: number;
    upcoming: number;
  };
  staff: {
    total: number;
  };
}

const EMPTY_DASHBOARD: DashboardStats = {
  tournaments: {
    total: 0,
    published: 0,
    drafts: 0,
    active: 0,
    completed: 0,
  },
  teams: {
    total: 0,
    approved: 0,
  },
  matches: {
    total: 0,
    completed: 0,
    upcoming: 0,
  },
  staff: {
    total: 0,
  },
};

interface StatCardProps {
  title: string;
  value: string | number;
  description: string;
  icon: string;
  color: string;
}

function StatCard({
  title,
  value,
  description,
  icon,
  color,
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <h3 className="mt-3 text-2xl font-black text-slate-900">
            {value}
          </h3>

          <p className="mt-2 text-xs text-slate-400">
            {description}
          </p>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl text-xl ${color}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

// ============================================
// DASHBOARD
// ============================================

export default function Dashboard() {
  const [dashboard, setDashboard] =
    useState<DashboardStats>(EMPTY_DASHBOARD);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response =
        await adminDashboardService.getOverview();

      // Backend returns:
      // response.data.data = {
      //   tournaments, teams, matches, staff
      // }

      if (!response) {
        throw new Error("Empty dashboard response");
      }

      setDashboard({
        tournaments: {
          total: response.tournaments?.total ?? 0,
          published: response.tournaments?.published ?? 0,
          drafts: response.tournaments?.drafts ?? 0,
          active: response.tournaments?.active ?? 0,
          completed: response.tournaments?.completed ?? 0,
        },

        teams: {
          total: response.teams?.total ?? 0,
          approved: response.teams?.approved ?? 0,
        },

        matches: {
          total: response.matches?.total ?? 0,
          completed: response.matches?.completed ?? 0,
          upcoming: response.matches?.upcoming ?? 0,
        },

        staff: {
          total: response.staff?.total ?? 0,
        },
      });
    } catch (err) {
      console.error("Dashboard error:", err);

      setError(
        "Unable to load dashboard information. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-600" />

          <p className="mt-4 text-sm text-slate-500">
            Loading dashboard...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // ERROR
  // ==========================================

  if (error) {
    return (
      <div className="p-6">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="font-semibold text-red-700">
            {error}
          </p>

          <button
            onClick={() => void fetchDashboard()}
            className="mt-4 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-8 p-4 sm:p-6 lg:p-8">

      {/* PAGE INTRO */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-black text-slate-900">
            Dashboard Overview
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Welcome to your Football Cup management dashboard.
          </p>
        </div>

        <button
          onClick={() => void fetchDashboard()}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <span>↻</span>
          Refresh Data
        </button>
      </div>

      {/* TOURNAMENT STATISTICS */}

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Tournament Statistics
          </h2>

          <p className="text-sm text-slate-500">
            Overview of your tournament activities.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard
            title="Total Tournaments"
            value={dashboard.tournaments.total}
            description={`${dashboard.tournaments.published} published`}
            icon="🏆"
            color="bg-emerald-100"
          />

          <StatCard
            title="Registered Teams"
            value={dashboard.teams.total}
            description={`${dashboard.teams.approved} approved`}
            icon="🛡️"
            color="bg-blue-100"
          />

          <StatCard
            title="Total Matches"
            value={dashboard.matches.total}
            description={`${dashboard.matches.upcoming} upcoming`}
            icon="⚽"
            color="bg-orange-100"
          />

          <StatCard
            title="Tournament Staff"
            value={dashboard.staff.total}
            description="Active staff members"
            icon="👥"
            color="bg-purple-100"
          />

        </div>
      </section>

      {/* ADDITIONAL STATISTICS */}

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Activity Overview
          </h2>

          <p className="text-sm text-slate-500">
            Detailed tournament, team and match statistics.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard
            title="Active Tournaments"
            value={dashboard.tournaments.active}
            description="Currently running"
            icon="🏅"
            color="bg-emerald-100"
          />

          <StatCard
            title="Draft Tournaments"
            value={dashboard.tournaments.drafts}
            description="Awaiting publication"
            icon="📝"
            color="bg-amber-100"
          />

          <StatCard
            title="Completed Tournaments"
            value={dashboard.tournaments.completed}
            description="Successfully completed"
            icon="🏆"
            color="bg-green-100"
          />

          <StatCard
            title="Completed Matches"
            value={dashboard.matches.completed}
            description="Successfully completed"
            icon="✅"
            color="bg-blue-100"
          />

        </div>
      </section>

      {/* PUBLICATION AND REGISTRATION OVERVIEW */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">

        <StatCard
          title="Published Tournaments"
          value={dashboard.tournaments.published}
          description="Available tournaments"
          icon="📢"
          color="bg-indigo-100"
        />

        <StatCard
          title="Approved Teams"
          value={dashboard.teams.approved}
          description="Teams approved for participation"
          icon="🛡️"
          color="bg-teal-100"
        />

      </section>

    </div>
  );
}
