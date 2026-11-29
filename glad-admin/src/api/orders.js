import { USE_MOCK, request, simulate } from './client.js';
import { orders } from '../data/mockDb.js';

// Expected API:
//   GET   /orders                       -> Order[]
//   GET   /orders/:id                   -> Order
//   PATCH /orders/:id/status  { status } -> Order
//   POST  /orders/:id/notes   { text }   -> Order

export async function getOrders() {
  if (!USE_MOCK) return request('/orders');
  return simulate(orders);
}

export async function getOrder(id) {
  if (!USE_MOCK) return request(`/orders/${id}`);
  const found = orders.find((o) => o.id === id);
  if (!found) throw new Error('Order not found');
  return simulate(found);
}

export async function updateOrderStatus(id, status) {
  if (!USE_MOCK) return request(`/orders/${id}/status`, { method: 'PATCH', body: { status } });
  const order = orders.find((o) => o.id === id);
  order.status = status;
  order.history.push({ status, at: new Date().toISOString() });
  return simulate(order, 300);
}

export async function addOrderNote(id, text) {
  if (!USE_MOCK) return request(`/orders/${id}/notes`, { method: 'POST', body: { text } });
  const order = orders.find((o) => o.id === id);
  order.notes.push({ text, at: new Date().toISOString() });
  return simulate(order, 200);
}
