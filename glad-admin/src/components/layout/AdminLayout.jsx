import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

// Wraps every page that needs a logged-in admin: sidebar + topbar + <Outlet /> for the page.
export default function AdminLayout() {
  const { isAuthenticated, isLoading, authError } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  if (isLoading) return <p className="page-loading">Checking admin session…</p>;
  if (authError) return <p className="page-error">Couldn’t restore your admin session: {authError.message}. Refresh the page to try again.</p>;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return (
    <div className="shell">
      <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
      {menuOpen && <div className="shell__scrim" onClick={() => setMenuOpen(false)} />}

      <div className="shell__main">
        <Topbar onMenuClick={() => setMenuOpen(true)} />
        <main className="shell__content">
          <Outlet />
        </main>
        <footer className="shell__footer">
          <em>Healthy Skin. Confident You.</em>
          <span>© {new Date().getFullYear()} Glad Skincare. All rights reserved.</span>
        </footer>
      </div>
    </div>
  );
}
