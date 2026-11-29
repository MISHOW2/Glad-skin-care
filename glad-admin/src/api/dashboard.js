import { USE_MOCK, request, simulate } from './client.js';
import { orders } from '../data/mockDb.js';

// Expected API: GET /dashboard -> {
//   stats: { todaySales, ordersToPack, ordersThisMonth, revenueThisMonth },
//   recentOrders: Order[]
// }

export async function getDashboard() {
  if (!USE_MOCK) return request('/dashboard');

  const dateKey = (date) => {
    const parts = new Intl.DateTimeFormat('en', {
      timeZone: 'Africa/Johannesburg',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const part = (type) => parts.find((item) => item.type === type).value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  };
  const currentDay = dateKey(new Date());
  const currentMonth = currentDay.slice(0, 7);
  const paidNonCancelled = orders.filter(
    (order) => order.payment.status === 'paid' && order.status !== 'cancelled' && order.payment.paidAt
  );
  const thisMonth = paidNonCancelled.filter((order) => dateKey(new Date(order.payment.paidAt)).slice(0, 7) === currentMonth);

  return simulate({
    stats: {
      todaySales: paidNonCancelled
        .filter((order) => dateKey(new Date(order.payment.paidAt)) === currentDay)
        .reduce((sum, o) => sum + o.total, 0),
      ordersToPack: orders.filter((order) =>
        order.payment.status === 'paid' && ['new', 'packing'].includes(order.status)
      ).length,
      ordersThisMonth: thisMonth.length,
      revenueThisMonth: thisMonth.reduce((sum, order) => sum + order.total, 0),
    },
    recentOrders: [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
  });
}
