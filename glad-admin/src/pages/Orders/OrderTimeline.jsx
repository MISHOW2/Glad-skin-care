import Icon from '../../components/ui/Icon.jsx';
import { FULFILMENT_FLOW, getStatusMeta } from '../../constants/status.js';
import { formatDateTime } from '../../utils/format.js';

export default function OrderTimeline({ status, history }) {
  if (status === 'cancelled') {
    return <p className="timeline__cancelled">This order was cancelled.</p>;
  }
  if (status === 'none') {
    return <p className="timeline__cancelled">Fulfilment has not started.</p>;
  }

  const currentIndex = FULFILMENT_FLOW.indexOf(status);

  return (
    <ol className="timeline">
      {FULFILMENT_FLOW.map((step, i) => {
        const state = i < currentIndex ? 'done' : i === currentIndex ? 'current' : 'todo';
        const reachedAt = history.find((h) => h.status === step)?.at;
        return (
          <li key={step} className={`timeline__step timeline__step--${state}`}>
            <span className="timeline__dot">{state === 'done' && <Icon name="check" size={12} />}</span>
            <div>
              <strong>{getStatusMeta('fulfilment', step).label}</strong>
              {state === 'current' && <small className="timeline__current">Current status</small>}
              {state !== 'todo' && reachedAt && <small>{formatDateTime(reachedAt)}</small>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
