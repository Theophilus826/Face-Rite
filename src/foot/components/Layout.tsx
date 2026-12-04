import { NavLink, Outlet, Link } from "react-router-dom";
import {
  Activity,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  Menu,
  Shield,
  Trophy,
  Users,
  X,
  Globe,
  UserCog,
} from "lucide-react";
import { useState } from "react";
const adminLinks = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/tournaments", label: "Tournaments", icon: Trophy },
  { to: "/admin/staff", label: "Staff & roles", icon: UserCog },
  { to: "/admin/teams", label: "Teams", icon: Users },
  { to: "/admin/matches", label: "Fixtures & results", icon: CalendarDays },
  { to: "/admin/payments", label: "Payments", icon: CreditCard },
];
export function AdminLayout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <Link to="/admin" className="brand">
          <span className="brand-mark">
            <Trophy size={20} />
          </span>
          <span>
            touchline<small>TOURNAMENT HQ</small>
          </span>
        </Link>
        <div className="side-label">WORKSPACE</div>
        <nav>
          {adminLinks.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="season-card">
            <div className="season-icon">
              <Activity size={17} />
            </div>
            <div>
              <b>Season 2026</b>
              <small>Manage your competition</small>
            </div>
          </div>
          <Link to="/" className="nav-link">
            <Globe size={18} />
            View public site
          </Link>
          <div className="user-row">
            <div className="avatar">AD</div>
            <div>
              <b>Administrator</b>
              <small>Super admin</small>
            </div>
            <Shield size={16} className="muted-icon" />
          </div>
        </div>
      </aside>
      {open && (
        <button
          className="mobile-scrim"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
        />
      )}
      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu icon-button"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X /> : <Menu />}
          </button>
          <div className="breadcrumb">
            Workspace <span>/</span> <b>Overview</b>
          </div>
          <div className="top-actions">
            <span className="live-dot" />{" "}
            <span className="top-status">System operational</span>
            <div className="top-avatar">AD</div>
          </div>
        </header>
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
