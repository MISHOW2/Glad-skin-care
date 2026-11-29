import { useState } from 'react';
import { useParams } from 'react-router-dom';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import ProductThumb from '../../components/ui/ProductThumb.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import OrderTimeline from './OrderTimeline.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { addOrderNote, getOrder, updateOrderStatus } from '../../api/orders.js';
import { FULFILMENT_FLOW, getStatusMeta } from '../../constants/status.js';
import { formatDateTime, formatPrice } from '../../utils/format.js';

export default function OrderDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const { data: order, loading, error, reload } = useAsync(() => getOrder(id), [id]);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);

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
  const nextStatus = flowIndex >= 0 ? FULFILMENT_FLOW[flowIndex + 1] : null;
  const isClosed = order.status === 'cancelled' || order.status === 'delivered';

  const changeStatus = async (status, message) => {
    setSaving(true);
    try {
      await updateOrderStatus(order.id, status);
      await reload();
      toast(message);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
      setCancelOpen(false);
    }
  };

  const saveNote = async () => {
    if (!noteText.trim()) return;
    setAddingNote(true);
    try {
      await addOrderNote(order.id, noteText.trim());
      setNoteText('');
      await reload();
      toast('Note added');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setAddingNote(false);
    }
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

            <section className="card">
              <h2>Order Notes</h2>
              {order.notes.length === 0 ? (
                <p className="muted">No notes yet.</p>
              ) : (
                <ul className="notes">
                  {order.notes.map((note) => (
                    <li key={note.at}>
                      {note.text}
                      <small>{formatDateTime(note.at)}</small>
                    </li>
                  ))}
                </ul>
              )}
              <textarea
                className="field__control"
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Write a note…"
              />
              <Button variant="outline" size="sm" onClick={saveNote} loading={addingNote} className="notes__add">
                Add note
              </Button>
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
                <dd>{order.address.street}, {order.address.city} {order.address.postalCode}</dd>
              </div>
              <div><dt>Delivery option</dt><dd>{order.deliveryName}</dd></div>
            </dl>
          </section>

          <section className="card">
            <h2>Order Status</h2>
            <OrderTimeline status={order.status} history={order.history} />

            {nextStatus && (
              <Button
                block
                loading={saving}
                onClick={() =>
                  changeStatus(nextStatus, `Marked as ${getStatusMeta('fulfilment', nextStatus).label}`)
                }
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
        <p>This can’t be undone.</p>
      </Modal>
    </>
  );
}
