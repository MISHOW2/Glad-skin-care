import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';

// crumbs: [{ label, to? }]  — last one has no `to`
export default function PageHeader({ title, subtitle, crumbs, actions }) {
  return (
    <header className="page-header">
      <div>
        {crumbs && (
          <nav className="crumbs" aria-label="Breadcrumb">
            {crumbs.map((crumb, i) => (
              <span key={crumb.label} className="crumbs__item">
                {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : <span>{crumb.label}</span>}
                {i < crumbs.length - 1 && <Icon name="chevron-right" size={14} />}
              </span>
            ))}
          </nav>
        )}
        <h1>{title}</h1>
        {subtitle && <p className="page-header__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  );
}
