import { NavLink } from 'react-router-dom';
import Icon from '../ui/Icon.jsx';
import Logo from '../ui/Logo.jsx';
import { NAV_ITEMS } from '../../constants/nav.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getOrders } from '../../api/orders.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export default function Sidebar({ open, onNavigate }) {
  const { logout } = useAuth();
  const toast = useToast();
  const { data: orders } = useAsync(getOrders, []);
  const newOrders = orders ? orders.filter((o) => o.status === 'new').length : 0;
  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      toast(`Could not revoke the server session: ${error.message}`, 'error');
    }
  };

  return (
    <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
      <div className="sidebar__logo">
        <Logo />
      </div>

      <nav className="sidebar__nav">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) => `nav-link ${isActive ? 'nav-link--active' : ''}`}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
            {item.label === 'Orders' && newOrders > 0 && (
              <span className="nav-link__count">{newOrders}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <button className="nav-link sidebar__logout" onClick={handleLogout}>
        <Icon name="logout" />
        <span>Log out</span>
      </button>
    </aside>
  );
}
