import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Icon from '../../components/ui/Icon.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { SkeletonRows } from '../../components/ui/Skeleton.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getOrders } from '../../api/orders.js';
import { FULFILMENT_STATUSES } from '../../constants/status.js';
import { formatDate, formatPrice, pluralise } from '../../utils/format.js';

const PAGE_SIZE = 8;
const RANGES = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: 'all', label: 'All time' },
];

export default function OrdersPage() {
  const { data: orders, loading, error } = useAsync(getOrders, []);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [range, setRange] = useState('all');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!orders) return [];
    const term = search.trim().toLowerCase();
    const cutoff = range === 'all' ? 0 : Date.now() - Number(range) * 86400000;

    return orders
      .filter((o) => status === 'all' || o.status === status)
      .filter((o) => new Date(o.createdAt).getTime() >= cutoff)
      .filter(
        (o) =>
          !term ||
          o.id.toLowerCase().includes(term) ||
          o.customer.name.toLowerCase().includes(term) ||
          o.items.some((i) => i.name.toLowerCase().includes(term))
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [orders, search, status, range]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Reset to page 1 whenever a filter changes
  const onFilter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  if (error) return <p className="page-error">Couldn’t load orders: {error.message}</p>;

  return (
    <>
      <PageHeader title="Orders" subtitle="View and manage customer orders, payments and fulfilment." />

      <section className="card">
        <div className="toolbar">
          <div className="input-icon toolbar__search">
            <Icon name="search" size={18} />
            <input
              value={search}
              onChange={onFilter(setSearch)}
              placeholder="Search orders, customers or products…"
            />
          </div>
          <select className="select" value={status} onChange={onFilter(setStatus)} aria-label="Filter by status">
            <option value="all">All status</option>
            {FULFILMENT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <select className="select" value={range} onChange={onFilter(setRange)} aria-label="Filter by date">
            {RANGES.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>

        {!loading && orders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            text="When customers place orders, they’ll appear here."
            actionLabel="View products"
            actionTo="/products"
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table table--orders">
                <thead>
                  <tr>
                    <th>Order</th><th>Date</th><th>Customer</th><th>Items</th>
                    <th>Total</th><th>Payment</th><th>Fulfilment</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <SkeletonRows rows={8} cols={8} />
                  ) : visible.length === 0 ? (
                    <tr><td colSpan={8} className="table__none">No orders match your filters.</td></tr>
                  ) : (
                    visible.map((order) => (
                      <tr key={order.id}>
                        <td><Link className="table__link" to={`/orders/${order.id}`}>#{order.id}</Link></td>
                        <td>{formatDate(order.createdAt)}</td>
                        <td>{order.customer.name}</td>
                        <td>
                          {pluralise(order.items.length, 'item')}
                          <small className="table__sub">{order.items.map((i) => i.name).join(', ')}</small>
                        </td>
                        <td>{formatPrice(order.total)}</td>
                        <td><StatusBadge type="payment" value={order.payment.status} /></td>
                        <td><StatusBadge value={order.status} /></td>
                        <td>
                          <Link className="icon-btn" to={`/orders/${order.id}`} aria-label={`Open order ${order.id}`}>
                            <Icon name="dots" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {!loading && (
              <div className="pagination">
                <span>
                  Showing {filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1} –{' '}
                  {Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} orders
                </span>
                <div className="pagination__buttons">
                  <button disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="Previous page">
                    <Icon name="chevron-left" size={16} />
                  </button>
                  <span className="pagination__current">{page}</span>
                  <button disabled={page === pages} onClick={() => setPage(page + 1)} aria-label="Next page">
                    <Icon name="chevron-right" size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
