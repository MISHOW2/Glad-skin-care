import { USE_MOCK, request, simulate } from './client.js';
import { buildSalesSeries, orders, products } from '../data/mockDb.js';

// Expected API: GET /dashboard -> {
//   stats: { todaySales, ordersToPack, ordersThisMonth, revenueThisMonth },
//   salesSeries: [{ date, total }],
//   bestSellers: [{ id, name, image, sold }],
//   recentOrders: Order[]
// }

export async function getDashboard() {
  if (!USE_MOCK) return request('/dashboard');

  const paid = orders.filter((o) => o.payment.status === 'paid');
  const today = new Date().toDateString();

  const sold = {};
  orders.forEach((o) =>
    o.items.forEach((i) => {
      sold[i.productId] = (sold[i.productId] || 0) + i.quantity;
    })
  );

  return simulate({
    stats: {
      todaySales: paid
        .filter((o) => new Date(o.createdAt).toDateString() === today)
        .reduce((sum, o) => sum + o.total, 0),
      ordersToPack: orders.filter((o) => ['new', 'packing'].includes(o.status)).length,
      ordersThisMonth: orders.length,
      revenueThisMonth: paid.reduce((sum, o) => sum + o.total, 0),
    },
    salesSeries: buildSalesSeries(),
    bestSellers: products
      .map((p) => ({ id: p.id, name: p.name, image: p.image, sold: sold[p.id] || 0 }))
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 5),
    recentOrders: [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
  });
}
