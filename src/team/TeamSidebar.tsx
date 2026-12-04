
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Shield,
  Users,
  UserCog,
  ArrowLeftRight,
  Trophy,
  CalendarDays,
  ClipboardList,
  Settings,
  X,
} from "lucide-react";

interface TeamSidebarProps {
  open: boolean;
  onClose: () => void;
}

const navigation = [
  {
    title: "Overview",
    links: [
      {
        name: "Dashboard",
        path: "/team/dashboard",
        icon: LayoutDashboard,
      },
      {
        name: "Team Profile",
        path: "/team/profile",
        icon: Shield,
      },
    ],
  },
  {
    title: "Team Management",
    links: [
      {
        name: "Players",
        path: "/team/players",
        icon: Users,
      },
      {
        name: "Team Staff",
        path: "/team/staff",
        icon: UserCog,
      },
      {
        name: "Transfers",
        path: "/team/transfers",
        icon: ArrowLeftRight,
      },
    ],
  },
  {
    title: "Competition",
    links: [
      {
        name: "Tournaments",
        path: "/team/tournaments",
        icon: Trophy,
      },
      {
        name: "Fixtures",
        path: "/team/fixtures",
        icon: CalendarDays,
      },
    ],
  },
  {
    title: "Match Management",
    links: [
      {
        name: "Matchday Squad",
        path: "/team/matchday",
        icon: ClipboardList,
      },
    ],
  },
];

export default function TeamSidebar({
  open,
  onClose,
}: TeamSidebarProps) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800 bg-slate-950 text-white transition-transform duration-300 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-slate-800 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600">
              <Shield size={23} />
            </div>

            <div>
              <h1 className="text-lg font-bold">
                Football Cup
              </h1>
              <p className="text-xs text-slate-400">
                Team Management
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white lg:hidden"
          >
            <X size={22} />
          </button>
        </div>

        <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-7">
          {navigation.map((section) => (
            <div key={section.title}>
              <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                {section.title}
              </p>

              <div className="space-y-1">
                {section.links.map((link) => {
                  const Icon = link.icon;

                  return (
                    <NavLink
                      key={link.path}
                      to={link.path}
                      end={link.path === "/team/dashboard"}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                          isActive
                            ? "bg-blue-600 text-white shadow-lg shadow-blue-900/20"
                            : "text-slate-400 hover:bg-slate-900 hover:text-white"
                        }`
                      }
                    >
                      <Icon size={19} />
                      {link.name}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <NavLink
            to="/team/settings"
            onClick={onClose}
            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 hover:bg-slate-900 hover:text-white"
          >
            <Settings size={19} />
            Settings
          </NavLink>
        </div>
      </aside>
    </>
  );
}
