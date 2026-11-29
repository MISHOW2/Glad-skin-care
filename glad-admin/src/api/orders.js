import { USE_MOCK, request, simulate } from './client.js';
import { orders } from '../data/mockDb.js';

// Expected API:
//   GET   /orders                       -> Order[]
//   GET   /orders/:id                   -> Order
//   PATCH /orders/:id/status  { status, courier?, trackingNumber?, trackingUrl? } -> Order

export async function getOrders() {
  if (!USE_MOCK) return request('/orders');
  return simulate(orders);
}

export async function getOrder(id) {
  if (!USE_MOCK) return request(`/orders/${encodeURIComponent(id)}`);
  const found = orders.find((o) => o.id === id);
  if (!found) throw new Error('Order not found');
  return simulate(found);
}

export async function updateOrderStatus(id, status, shipping = {}) {
  if (!USE_MOCK) return request(`/orders/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status, ...shipping } });
  const order = orders.find((o) => o.id === id);
  if (!order) throw new Error('Order not found');
  if (order.payment.status !== 'paid' && ['new', 'packing', 'shipped', 'delivered'].includes(status)) {
    throw new Error('Only paid orders can be fulfilled.');
  }
  const flow = ['new', 'packing', 'shipped', 'delivered'];
  const currentIndex = flow.indexOf(order.status);
  if (status === 'cancelled') {
    if (order.status === 'shipped' || order.status === 'delivered' || order.status === 'cancelled') {
      throw new Error('This order can no longer be cancelled.');
    }
  } else if (flow[currentIndex + 1] !== status) {
    throw new Error('Invalid order status change.');
  }
  if (status === 'shipped') {
    if (!shipping.courier?.trim() || !shipping.trackingNumber?.trim()) {
      throw new Error('Courier and tracking number are required.');
    }
    if (shipping.trackingUrl) {
      try {
        if (new URL(shipping.trackingUrl).protocol !== 'https:') throw new Error();
      } catch {
        throw new Error('Tracking link must be a valid HTTPS URL.');
      }
    }
    order.courier = shipping.courier.trim();
    order.trackingNumber = shipping.trackingNumber.trim();
    order.trackingUrl = shipping.trackingUrl?.trim() || '';
  }
  order.status = status;
  order.history.push({ status, at: new Date().toISOString() });
  return simulate(order, 300);
}
