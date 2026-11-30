import { useState } from 'react';
import { useParams } from 'react-router-dom';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Modal from '../../components/ui/Modal.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import ProductThumb from '../../components/ui/ProductThumb.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import OrderTimeline from './OrderTimeline.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { getOrder, updateOrderStatus } from '../../api/orders.js';
import { FULFILMENT_FLOW, getStatusMeta } from '../../constants/status.js';
import { formatDateTime, formatPrice } from '../../utils/format.js';

export default function OrderDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const { data: order, loading, error, reload } = useAsync(() => getOrder(id), [id]);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [shippingOpen, setShippingOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [shipping, setShipping] = useState({ courier: '', trackingNumber: '', trackingUrl: '' });
  const [shippingErrors, setShippingErrors] = useState({});

  if (error) return <p className="page-error">{error.message}</p>;
  if (loading && !order) {
    return (
      <>
        <PageHeader title={`Order #${id}`} />
        <Skeleton height={420} radius={16} />
      </>
    );
  }

  const flowIndex = FULFILMENT_FLOW.indexOf(order.status);
  const nextStatus = order.payment.status === 'paid' && flowIndex >= 0
    ? FULFILMENT_FLOW[flowIndex + 1]
    : null;
  const isClosed = order.status === 'cancelled' || order.status === 'delivered';

  const changeStatus = async (status, message, details = {}) => {
    setSaving(true);
    try {
      await updateOrderStatus(order.id, status, details);
      await reload();
      toast(message);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
      setCancelOpen(false);
      setShippingOpen(false);
    }
  };

  const confirmShipping = () => {
    const errors = {};
    if (!shipping.courier.trim()) errors.courier = 'Courier is required';
    if (!shipping.trackingNumber.trim()) errors.trackingNumber = 'Tracking number is required';
    if (shipping.trackingUrl.trim()) {
      try {
        if (new URL(shipping.trackingUrl).protocol !== 'https:') errors.trackingUrl = 'Tracking link must use HTTPS';
      } catch {
        errors.trackingUrl = 'Enter a valid HTTPS tracking link';
      }
    }
    setShippingErrors(errors);
    if (Object.keys(errors).length) return;
    changeStatus('shipped', 'Marked as Shipped', shipping);
  };

  return (
    <>
      <PageHeader
        title={`Order #${order.id}`}
        crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Orders', to: '/orders' }, { label: `#${order.id}` }]}
      />

      <div className="detail-grid">
        {/* ---- Left column ---- */}
        <div className="detail-col">
          <section className="card">
            <div className="order-title">
              <h2>Order #{order.id}</h2>
              <StatusBadge type="payment" value={order.payment.status} />
            </div>
            <p className="muted">Placed on {formatDateTime(order.createdAt)}</p>
          </section>

          <section className="card">
            <h2>Order Items</h2>
            <div className="table-wrap">
              <table className="table table--items">
                <thead>
                  <tr><th>Product</th><th>Price</th><th>Qty</th><th className="right">Total</th></tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.productId}>
                      <td>
                        <div className="item-cell">
                          <ProductThumb src={item.image} name={item.name} size={64} />
                          <div>
                            <strong>{item.name}</strong>
                            <small className="table__sub">{item.size}</small>
                            <small className="table__sub">{item.shortDescription}</small>
                          </div>
                        </div>
                      </td>
                      <td>{formatPrice(item.price)}</td>
                      <td>{item.quantity}</td>
                      <td className="right"><strong>{formatPrice(item.price * item.quantity)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <dl className="totals">
              <div><dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
              <div><dt>Delivery Fee</dt><dd>{formatPrice(order.deliveryPrice)}</dd></div>
              <div className="totals__grand"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
            </dl>
          </section>

          <div className="detail-pair">
            <section className="card">
              <h2>Payment Information</h2>
              <dl className="info">
                <div>
                  <dt>Payment reference</dt>
                  <dd>{order.payment.reference} <StatusBadge type="payment" value={order.payment.status} /></dd>
                </div>
                <div><dt>Payment method</dt><dd>{order.payment.method}</dd></div>
                {order.payment.paidAt && (
                  <div><dt>Paid on</dt><dd>{formatDateTime(order.payment.paidAt)}</dd></div>
                )}
              </dl>
            </section>

          </div>
        </div>

        {/* ---- Right column ---- */}
        <div className="detail-col">
          <section className="card">
            <h2>Customer Information</h2>
            <dl className="info">
              <div><dt>Full name</dt><dd>{order.customer.name}</dd></div>
              <div><dt>Email</dt><dd>{order.customer.email}</dd></div>
              <div><dt>Phone</dt><dd>{order.customer.phone}</dd></div>
            </dl>
          </section>

          <section className="card">
            <h2>Delivery Information</h2>
            <dl className="info">
              <div>
                <dt>Delivery address</dt>
                <dd className="address-fields">
                  <span>{order.address.street}</span>
                  {order.address.suburb && <span>{order.address.suburb}</span>}
                  <span>{order.address.city}</span>
                  <span>{order.address.province}</span>
                  <span>{order.address.postalCode}</span>
                  {order.address.storeLocation && <span>Collection point: {order.address.storeLocation}</span>}
                </dd>
              </div>
              <div><dt>Delivery option</dt><dd>{order.deliveryName}</dd></div>
              {order.courier && <div><dt>Courier</dt><dd>{order.courier}</dd></div>}
              {order.trackingNumber && <div><dt>Tracking number</dt><dd>{order.trackingNumber}</dd></div>}
              {/^https:\/\//i.test(order.trackingUrl || '') && (
                <div><dt>Tracking link</dt><dd><a href={order.trackingUrl} target="_blank" rel="noreferrer">Track order</a></dd></div>
              )}
            </dl>
          </section>

          <section className="card">
            <h2>Order Status</h2>
            <OrderTimeline status={order.status} history={order.history} />

            {nextStatus && (
              <Button
                block
                loading={saving}
                onClick={() => nextStatus === 'shipped'
                  ? setShippingOpen(true)
                  : changeStatus(nextStatus, `Marked as ${getStatusMeta('fulfilment', nextStatus).label}`)}
              >
                Update status → {getStatusMeta('fulfilment', nextStatus).label}
              </Button>
            )}
            <Button block variant="outline" className="no-print" onClick={() => window.print()}>
              Print packing slip
            </Button>
            {!isClosed && (
              <button className="link-muted" onClick={() => setCancelOpen(true)}>
                Cancel order
              </button>
            )}
          </section>
        </div>
      </div>

      <Modal
        open={cancelOpen}
        title={`Cancel order #${order.id}?`}
        onClose={() => setCancelOpen(false)}
        onConfirm={() => changeStatus('cancelled', 'Order cancelled')}
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        loading={saving}
      >
        <p>
          This can’t be undone.
          {order.payment.status === 'paid' && ' The refund must be processed separately in PayFast.'}
        </p>
      </Modal>

      <Modal
        open={shippingOpen}
        title={`Ship order #${order.id}`}
        onClose={() => setShippingOpen(false)}
        onConfirm={confirmShipping}
        confirmLabel="Mark as shipped"
        cancelLabel="Go back"
        loading={saving}
      >
        <div className="shipping-fields">
          <Field
            label="Courier"
            required
            value={shipping.courier}
            onChange={(event) => setShipping((current) => ({ ...current, courier: event.target.value }))}
            error={shippingErrors.courier}
          />
          <Field
            label="Tracking number"
            required
            value={shipping.trackingNumber}
            onChange={(event) => setShipping((current) => ({ ...current, trackingNumber: event.target.value }))}
            error={shippingErrors.trackingNumber}
          />
          <Field
            label="Tracking link (optional)"
            type="url"
            inputMode="url"
            value={shipping.trackingUrl}
            onChange={(event) => setShipping((current) => ({ ...current, trackingUrl: event.target.value }))}
            placeholder="https://..."
            error={shippingErrors.trackingUrl}
          />
        </div>
      </Modal>
    </>
  );
}
