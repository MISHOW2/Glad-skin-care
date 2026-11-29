import Icon from './Icon.jsx';
import { getStatusMeta } from '../../constants/status.js';

// type: 'payment' | 'fulfilment'
export default function StatusBadge({ type = 'fulfilment', value }) {
  const { label, tone } = getStatusMeta(type, value ?? 'none');
  return (
    <span className={`badge badge--${tone}`}>
      {value === 'delivered' && <Icon name="check" size={14} />}
      {label}
    </span>
  );
}
