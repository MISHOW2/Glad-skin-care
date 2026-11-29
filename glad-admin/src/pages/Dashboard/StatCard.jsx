import Icon from '../../components/ui/Icon.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';

export default function StatCard({ icon, label, value, note, loading }) {
  return (
    <div className="card stat">
      <span className="stat__icon">
        <Icon name={icon} size={24} />
      </span>
      <div>
        <p className="stat__label">{label}</p>
        {loading ? <Skeleton height={28} width={110} /> : <p className="stat__value">{value}</p>}
        <p className="stat__note">{note}</p>
      </div>
    </div>
  );
}
