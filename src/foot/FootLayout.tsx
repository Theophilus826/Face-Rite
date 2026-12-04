
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

// ============================================
// TYPES
// ============================================

interface AdminUser {
  _id?: string;
  name?: string;
  email?: string;
  role?: string;
}

interface AdminLayoutProps {
  user?: AdminUser | null;
  onLogout?: () => void | Promise<void>;
  loginPath?: string;
}

interface NavigationItem {
  label: string;
  path: string;
  icon: string;
  end?: boolean;
}

interface NavigationSection {
  title: string;
  items: NavigationItem[];
}

interface IconProps {
  name: string;
  size?: number;
}

interface SidebarContentProps {
  onNavigate?: () => void;
  onLogout: () => void;
  user?: AdminUser | null;
}

// ============================================
// NAVIGATION
// ============================================

const navigation: NavigationSection[] = [
  {
    title: "OVERVIEW",
    items: [
      {
        label: "Dashboard",
        path: "/footadmin",
        icon: "dashboard",
        end: true,
      },
    ],
  },
  {
    title: "TOURNAMENT MANAGEMENT",
    items: [
      {
        label: "Tournaments",
        path: "/footadmin/tournaments",
        icon: "trophy",
      },
      {
        label: "Committee Staff",
        path: "/footadmin/staff",
        icon: "users",
      },
      {
        label: "Teams",
        path: "/footadmin/teams",
        icon: "shield",
      },
      {
        label: "Matches",
        path: "/footadmin/matches",
        icon: "football",
      },
      {
        label: "Payments",
        path: "/footadmin/payments",
        icon: "wallet",
      },
    ],
  },
  {
    title: "ADMINISTRATION",
    items: [
      {
        label: "Users",
        path: "/footadmin/users",
        icon: "user",
      },
      {
        label: "Reports",
        path: "/footadmin/reports",
        icon: "chart",
      },
      {
        label: "Activity Logs",
        path: "/footadmin/activity-logs",
        icon: "activity",
      },
      {
        label: "System Settings",
        path: "/footadmin/settings",
        icon: "settings",
      },
    ],
  },
];

// ============================================
// PAGE TITLES
// ============================================

const pageTitles = [
  { path: "/footadmin", title: "Dashboard", end: true },
  { path: "/footadmin/tournaments/new", title: "Create Tournament" },
  { path: "/footadmin/tournaments", title: "Tournaments" },
  { path: "/footadmin/staff", title: "Staff Management" },
  { path: "/footadmin/teams", title: "Teams" },
  { path: "/footadmin/matches", title: "Matches" },
  { path: "/footadmin/payments", title: "Payments" },
  { path: "/footadmin/users", title: "Users" },
  { path: "/footadmin/reports", title: "Reports" },
  { path: "/footadmin/activity-logs", title: "Activity Logs" },
  { path: "/footadmin/settings", title: "System Settings" },
];

// ============================================
// PAGE TITLE HANDLER
// ============================================

function getPageTitle(pathname: string): string {
  // Tournament committee
  if (pathname.includes("/committee")) {
    return "Tournament Committee";
  }

  // Tournament settings
  if (/\/tournaments\/[^/]+\/settings\/?$/.test(pathname)) {
    return "Tournament Settings";
  }

  // Tournament pages
  if (pathname.includes("/tournaments/")) {
    if (pathname.endsWith("/new")) {
      return "Create Tournament";
    }

    return "Tournament Details";
  }

  // Other admin pages
  const page = pageTitles.find((item) =>
    item.end
      ? pathname === item.path
      : pathname === item.path ||
        pathname.startsWith(`${item.path}/`)
  );

  return page?.title || "Admin Dashboard";
}

// ============================================
// ICON COMPONENT
// ============================================

function Icon({ name, size = 20 }: IconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "shrink-0",
    "aria-hidden": true as const,
  };

  const icons: Record<string, ReactNode> = {
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),

    trophy: (
      <>
        <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
        <path d="M7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4" />
      </>
    ),

    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),

    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),

    football: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m12 7 3 2-1 4h-4l-1-4 3-2Z" />
        <path d="M8 4l1 3M16 4l-1 3M4 11l5 2M20 11l-5 2M8 19l1-6M16 19l-1-6" />
      </>
    ),

    wallet: (
      <>
        <rect x="3" y="5" width="18" height="15" rx="2" />
        <path d="M3 8h18M16 14h2M3 5V4a2 2 0 0 1 2-2h13" />
      </>
    ),

    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),

    chart: (
      <>
        <path d="M3 3v18h18" />
        <path d="m7 14 4-4 4 3 6-7" />
      </>
    ),

    activity: <path d="M3 12h4l3-9 4 18 3-9h4" />,

    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.9l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.9Z" />
      </>
    ),

    menu: <path d="M4 6h16M4 12h16M4 18h16" />,

    close: <path d="m18 6-12 12M6 6l12 12" />,

    logout: (
      <>
        <path d="M10 17l5-5-5-5M15 12H3" />
        <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
      </>
    ),

    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
  };

  return <svg {...common}>{icons[name] || icons.dashboard}</svg>;
}

// ============================================
// SIDEBAR CONTENT
// ============================================

function SidebarContent({
  onNavigate,
  onLogout,
  user,
}: SidebarContentProps) {
  const initials = (user?.name || "Admin")
    .charAt(0)
    .toUpperCase();

  return (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-lg">
          <Icon name="football" size={24} />
        </div>

        <div>
          <h1 className="text-base font-black tracking-wide text-white">
            FOOTBALL CUP
          </h1>

          <p className="text-[10px] font-semibold uppercase tracking-[2px] text-emerald-400">
            Admin Console
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav
        aria-label="Admin navigation"
        className="flex-1 space-y-7 overflow-y-auto px-3 py-6"
      >
        {navigation.map((section) => (
          <div key={section.title}>
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[1.5px] text-slate-500">
              {section.title}
            </p>

            <div className="space-y-1">
              {section.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                      isActive
                        ? "bg-emerald-600 text-white shadow-lg"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    }`
                  }
                >
                  <Icon name={item.icon} size={19} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* User Profile */}
      <div className="border-t border-white/10 p-3">
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-sm font-bold text-white">
            {initials}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {user?.name || "Administrator"}
            </p>

            <p className="text-xs text-slate-500">
              {user?.role || "Control Panel"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
        >
          <Icon name="logout" size={19} />
          Sign out
        </button>
      </div>
    </div>
  );
}

// ============================================
// ADMIN LAYOUT
// ============================================

export default function FootLayout({
  user,
  onLogout,
  loginPath = "/login",
}: AdminLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const pageTitle = getPageTitle(location.pathname);

  const initials = (user?.name || "Admin")
    .charAt(0)
    .toUpperCase();

  // Close mobile sidebar after navigation.
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Logout handler.
  const handleLogout = async () => {
    try {
      if (onLogout) {
        await onLogout();
      } else {
        navigate(loginPath, { replace: true });
      }
    } finally {
      setMobileOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* DESKTOP SIDEBAR */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] bg-slate-950 lg:block">
        <SidebarContent
          onLogout={handleLogout}
          user={user}
        />
      </aside>

      {/* MOBILE OVERLAY */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* MOBILE SIDEBAR */}
      <aside
        id="mobile-admin-sidebar"
        aria-label="Mobile admin navigation"
        aria-hidden={!mobileOpen}
        className={`fixed inset-y-0 left-0 z-50 w-[280px] bg-slate-950 transition-transform duration-300 lg:hidden ${
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="absolute right-3 top-5 z-10 rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Close navigation"
        >
          <Icon name="close" />
        </button>

        <SidebarContent
          onNavigate={() => setMobileOpen(false)}
          onLogout={handleLogout}
          user={user}
        />
      </aside>

      {/* MAIN CONTENT */}
      <div className="min-h-screen lg:pl-[260px]">
        {/* HEADER */}
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {/* Mobile Menu */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              aria-controls="mobile-admin-sidebar"
            >
              <Icon name="menu" />
            </button>

            {/* Page Title */}
            <div className="min-w-0">
              <p className="hidden text-xs font-medium text-slate-400 sm:block">
                Football Cup / Administration
              </p>

              <h2 className="truncate text-lg font-bold text-slate-900">
                {pageTitle}
              </h2>
            </div>
          </div>

          {/* HEADER ACTIONS */}
          <div className="flex items-center gap-3">
            {/* Notifications */}
            <div
              className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500"
              aria-label="Notifications"
              title="Notifications"
            >
              <Icon name="bell" size={19} />
            </div>

            <div className="hidden h-8 w-px bg-slate-200 sm:block" />

            {/* User Profile */}
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">
                {initials}
              </div>

              <div className="hidden sm:block">
                <p className="max-w-[140px] truncate text-sm font-bold text-slate-800">
                  {user?.name || "Administrator"}
                </p>

                <p className="text-xs text-slate-400">
                  {user?.role || "Super Admin"}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="min-h-[calc(100vh-76px)]">
          <Outlet />
        </main>

        {/* FOOTER */}
        <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-400 sm:px-6">
          © {new Date().getFullYear()} Football Cup Management System
        </footer>
      </div>
    </div>
  );
}
