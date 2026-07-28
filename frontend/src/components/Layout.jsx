import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span>Platform</span>
          AI News
        </div>
        <nav className="nav">
          <NavLink to="/" end>
            Today
          </NavLink>
          <NavLink to="/important">Important</NavLink>
          <NavLink to="/calendar">Track news</NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/collaborators">Expand knowledge</NavLink>
          )}
        </nav>
        <div className="sidebar-foot">
          <div className="user-chip">
            <strong>{user?.name}</strong>
            {user?.email}
          </div>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            Log out
          </button>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
