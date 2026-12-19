import { LogOut } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Home" },
  { to: "/resume", label: "Resume" },
  { to: "/preferences", label: "Prefs" },
  { to: "/jobs", label: "Jobs" },
  { to: "/approval", label: "Approval" },
  { to: "/applications", label: "Apps" },
];

export function Layout() {
  const { user, logout } = useAuth();
  const initials = (user?.name || "A").slice(0, 2).toUpperCase();

  return (
    <div className="app-wrapper">
      <header className="topbar">
        <div className="brand-pill">
          <div className="avatar-circle">
            {initials}
            <span className="online-dot" />
          </div>
          <div>
            <div className="brand-title">{user?.name || "ApplyPilot"}</div>
            <div className="brand-sub">ApplyPilot Buddy</div>
          </div>
        </div>

        <nav className="top-nav">
          {NAV_ITEMS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `top-nav-link ${isActive ? "active" : ""}`}
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <button className="btn btn-secondary" onClick={logout} style={{ padding: "7px 14px" }}>
          <LogOut size={15} />
          Sign out
        </button>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
