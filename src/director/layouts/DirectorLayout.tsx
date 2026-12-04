
import { useState, useEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";

const navigation = [
  {
    name: "Dashboard",
    path: "/director/dashboard",
    icon: "◫",
  },
  {
    name: "My Appointment",
    path: "/director/appointment",
    icon: "📩",
  },
  {
    name: "My Tournaments",
    path: "/director/tournaments",
    icon: "🏆",
  },
  {
    name: "Teams",
    path: "/director/teams",
    icon: "👥",
  },
  {
    name: "Team Registrations",
    path: "/director/team-registrations",
    icon: "🛡️",
  },
  {
    name: "Matches",
    path: "/director/fixtures",
    icon: "⚽",
  },
  {
    name: "Results",
    path: "/director/results",
    icon: "📊",
  },
  {
    name: "Committee",
    path: "/director/committee",
    icon: "🧑‍💼",
  },
  {
    name: "Finance",
    path: "/director/finance",
    icon: "💰",
  },
  {
    name: "Reports",
    path: "/director/reports",
    icon: "📈",
  },
];

export default function DirectorLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Close mobile sidebar whenever the route changes
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Determine the current page title
  const getPageTitle = () => {
    const path = location.pathname;

    if (path.includes("/matches") || path.includes("/fixtures")) {
      return "Match Management";
    }

    if (path.includes("/results")) return "Results Management";
    if (path.includes("/committee")) return "Committee Management";
    if (path.includes("/finance")) return "Finance Management";
    if (path.includes("/reports")) return "Tournament Reports";
    if (path.includes("/team-registrations")) {
      return "Team Registration Review";
    }
    if (path.includes("/teams")) return "Team Management";
    if (path.includes("/appointment")) return "My Appointment";
    if (path.includes("/tournaments")) return "My Tournaments";
    if (path.includes("/dashboard")) return "Dashboard";

    return "Director Portal";
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800 bg-slate-900 transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex h-20 shrink-0 items-center gap-3 border-b border-slate-800 px-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-xl">
            🏆
          </div>

          <div>
            <h1 className="text-lg font-bold">Tournament Hub</h1>
            <p className="text-xs text-slate-400">Director Portal</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-2 overflow-y-auto px-4 py-6">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Management
          </p>

          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/director/dashboard"}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-900/30"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <span className="text-lg">{item.icon}</span>
              {item.name}
            </NavLink>
          ))}
        </nav>

        {/* Sidebar footer */}
        <div className="shrink-0 border-t border-slate-800 p-5">
          <div className="rounded-xl bg-slate-800 p-4">
            <p className="text-sm font-semibold">Tournament Director</p>
            <p className="mt-1 text-xs text-slate-400">
              Management Portal
            </p>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="min-h-screen lg:pl-72">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-800 bg-slate-950/95 px-5 backdrop-blur-lg sm:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
              aria-label="Toggle navigation"
              aria-expanded={sidebarOpen}
            >
              ☰
            </button>

            <div>
              <h2 className="text-lg font-bold">{getPageTitle()}</h2>
              <p className="hidden text-xs text-slate-400 sm:block">
                Manage your tournaments
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">Tournament Director</p>
              <p className="text-xs text-slate-400">Authorized Account</p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 font-bold">
              TD
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="min-w-0 p-5 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
