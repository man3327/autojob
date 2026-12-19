import {
  Briefcase,
  CheckSquare,
  FileText,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Sliders,
} from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/resume", label: "Resume", icon: FileText },
  { to: "/preferences", label: "Preferences", icon: Sliders },
  { to: "/jobs", label: "Jobs", icon: Briefcase, badge: "Ph 2" },
  { to: "/approval", label: "Approval", icon: CheckSquare, badge: "Ph 3" },
  { to: "/applications", label: "Applications", icon: ListChecks, badge: "Ph 4-5" },
];

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">ApplyPilot</div>
        <nav className="nav-list">
          {NAV_ITEMS.map(({ to, label, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              <Icon size={18} />
              <span>{label}</span>
              {badge && <span className="nav-badge">{badge}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div style={{ fontSize: "0.85rem", color: "#cbd5e1", marginBottom: 10 }}>
            <div style={{ fontWeight: 600 }}>{user?.name}</div>
            <div style={{ fontSize: "0.78rem", color: "#94a3b8" }}>{user?.email}</div>
          </div>
          <button className="btn btn-secondary" style={{ width: "100%" }} onClick={logout}>
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
