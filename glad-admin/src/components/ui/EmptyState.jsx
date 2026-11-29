import Icon from './Icon.jsx';
import Button from './Button.jsx';

export default function EmptyState({ title, text, actionLabel, actionTo, icon = 'package' }) {
  return (
    <div className="empty">
      <span className="empty__icon">
        <Icon name={icon} size={44} />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      {actionLabel && <Button to={actionTo}>{actionLabel}</Button>}
    </div>
  );
}
