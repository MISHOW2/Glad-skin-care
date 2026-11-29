import Icon from '../ui/Icon.jsx';
import Logo from '../ui/Logo.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { initials } from '../../utils/format.js';

export default function Topbar({ onMenuClick }) {
  const { user } = useAuth();

  return (
    <div className="topbar">
      <button className="topbar__menu" onClick={onMenuClick} aria-label="Open menu">
        <Icon name="menu" />
      </button>
      <div className="topbar__logo">
        <Logo size="sm" />
      </div>

      <div className="topbar__right">
        <button className="topbar__bell" aria-label="Notifications">
          <Icon name="bell" />
          <span className="topbar__dot" />
        </button>
        <div className="topbar__user">
          <span className="avatar">{initials(user?.name)}</span>
          <span className="topbar__user-text">
            <strong>{user?.name}</strong>
            <small>{user?.role}</small>
          </span>
        </div>
      </div>
    </div>
  );
}
