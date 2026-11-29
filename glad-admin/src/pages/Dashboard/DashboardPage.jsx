import { Link } from 'react-router-dom';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Icon from '../../components/ui/Icon.jsx';
import Button from '../../components/ui/Button.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { SkeletonRows } from '../../components/ui/Skeleton.jsx';
import StatCard from './StatCard.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getDashboard } from '../../api/dashboard.js';
import { formatDateTime, formatPrice, pluralise } from '../../utils/format.js';

export default function DashboardPage() {
  const { data, loading, error } = useAsync(getDashboard, []);
  const stats = data?.stats;

  if (error) return <p className="page-error">Couldn’t load the dashboard: {error.message}</p>;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Natural care. Real results." />

      <section className="stat-grid">
        <StatCard loading={loading} icon="chart" label="TODAY’S SALES" value={formatPrice(stats?.todaySales)} note="Paid orders today" />
        <StatCard loading={loading} icon="package" label="ORDERS TO PACK" value={stats?.ordersToPack} note="Awaiting fulfilment" />
        <StatCard loading={loading} icon="cart" label="ORDERS THIS MONTH" value={stats?.ordersThisMonth} note="Paid, excluding cancelled" />
        <StatCard loading={loading} icon="coins" label="REVENUE THIS MONTH" value={formatPrice(stats?.revenueThisMonth)} note="Paid, excluding cancelled" />
      </section>

      <section className="card">
        <div className="card__head">
          <h2>Recent Orders</h2>
          <Link to="/orders" className="link-arrow">
            View all orders <Icon name="arrow-right" size={16} />
          </Link>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Order #</th><th>Date</th><th>Customer</th><th>Products</th>
                <th>Total</th><th>Payment</th><th>Fulfilment</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonRows rows={5} cols={8} />
              ) : (
                data.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>#{order.id}</strong></td>
                    <td>{formatDateTime(order.createdAt).replace(' at ', ', ')}</td>
                    <td>{order.customer.name}</td>
                    <td>{pluralise(order.items.length, 'item')}</td>
                    <td>{formatPrice(order.total)}</td>
                    <td><StatusBadge type="payment" value={order.payment.status} /></td>
                    <td><StatusBadge value={order.status} /></td>
                    <td><Button to={`/orders/${order.id}`} variant="outline" size="sm">View</Button></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
