import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from '../components/NotificationBell';

export default function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">TicketDesk</div>
        <nav className="sidebar-nav">
          <NavLink to="/tickets" className={({ isActive }) => (isActive ? 'active' : '')}>
            Tickets
          </NavLink>
          <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'active' : '')}>
            Dashboard
          </NavLink>
        </nav>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-spacer" />
          <NotificationBell />
          <div className="topbar-user">
            <span>
              {user?.name} <em>({user?.role})</em>
            </span>
            <button type="button" onClick={logout}>
              Logout
            </button>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
