import { products, deliveryOptions , orders} from '../data/db.js';


export function getOrders(req, res) {
  res.json(orders);
}
export function createOrder(req, res) {
  const { items, deliveryId, contact, address } = req.body ?? {};

  // 1. Basic presence checks
  if (!Array.isArray(items) || items.length === 0 || !deliveryId || !contact || !address) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // 2. Validate contact and address fields
  if (!contact.email || !contact.phone) {
    return res.status(400).json({ error: 'Incomplete contact details' });
  }
  if (!address.firstName || !address.lastName || !address.street || !address.city ||
      !address.postalCode || !address.province) {
    return res.status(400).json({ error: 'Incomplete address' });
  }

  // 3. Validate delivery option
  const delivery = deliveryOptions.find(d => d.id === deliveryId);
  if (!delivery) {
    return res.status(400).json({ error: 'Invalid delivery option' });
  }

  // 4. Validate items and calculate the total on the server
  let subtotal = 0;
  const orderItems = [];

  for (const item of items) {
    if (!item || typeof item !== 'object') {
      return res.status(400).json({ error: 'Invalid order item' });
    }

    const product = products.find(p => p.id === item.id);

    if (!product) {
      return res.status(400).json({ error: `Unknown product: ${item.id}` });
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
      return res.status(400).json({ error: `Invalid quantity for ${product.id}` });
    }

    subtotal += product.price * item.quantity;
    orderItems.push({ productId: product.id, quantity: item.quantity, price: product.price });
  }

  const total = subtotal + delivery.price;

  // 5. Build and store the order
  const order = {
    id: Date.now().toString(),
    items: orderItems,
    deliveryId,
    contact,
    address,
    subtotal,
    deliveryPrice: delivery.price,
    total,
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  orders.push(order);

  // 6. Return the order so the front end can show a confirmation
  res.status(201).json({
    message: 'Order created successfully',
    orderId: order.id,
    total: order.total
  });
}