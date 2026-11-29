// In-memory sample data so the admin runs without a backend (VITE_USE_MOCK=true).
// Mirrors the shape of your Express arrays. Prices are in cents. Resets on page refresh.

const daysAgo = (days, hour = 12, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

export const mockUser = {
  id: 1,
  name: 'Mixo S.',
  role: 'Admin',
  email: 'admin@gladskincare.co.za',
};
export let MOCK_PASSWORD = 'glad1234';
export const setMockPassword = (next) => {
  MOCK_PASSWORD = next;
};

export let orderNotificationEmail = '';
export const setOrderNotificationEmail = (next) => {
  orderNotificationEmail = next;
};

export const products = [
  {
    id: 'soap',
    name: 'Natural Soap Bar',
    size: '100g',
    price: 8900,
    image: '',
    shortDescription: 'Gently cleanses and nourishes.',
    description:
      'A handcrafted soap made with natural ingredients that cleanse while helping maintain skin moisture.',
    ingredients: ['Coconut Oil', 'Olive Oil', 'Shea Butter'],
    visible: true,
  },
  {
    id: 'turmeric-scrub',
    name: 'Turmeric Body Scrub',
    size: '100ml',
    price: 12900,
    image: '',
    shortDescription: 'Exfoliates for smoother skin.',
    description: 'An exfoliating scrub formulated to leave skin feeling refreshed and smooth.',
    ingredients: ['Turmeric', 'Sugar', 'Vitamin E'],
    visible: true,
  },
  {
    id: 'tissue-oil',
    name: 'Tissue Oil',
    size: '100ml',
    price: 14900,
    image: '',
    shortDescription: 'Helps improve skin elasticity.',
    description:
      'A lightweight, fast-absorbing oil that deeply nourishes and helps improve skin elasticity.',
    ingredients: ['Jojoba Oil', 'Vitamin E', 'Sweet Almond Oil', 'Argan Oil', 'Essential Oils'],
    visible: true,
  },
  {
    id: 'charcoal-scrub',
    name: 'Charcoal Body Scrub',
    size: '100ml',
    price: 13900,
    image: '',
    shortDescription: 'Draws out impurities.',
    description: 'A detoxifying scrub with activated charcoal that lifts away dirt and impurities.',
    ingredients: ['Activated Charcoal', 'Sugar', 'Coconut Oil'],
    visible: false,
  },
  {
    id: 'body-lotion',
    name: 'Body Lotion',
    size: '100ml',
    price: 16900,
    image: '',
    shortDescription: 'Locks in moisture all day.',
    description: 'A rich, creamy lotion that keeps skin soft and hydrated throughout the day.',
    ingredients: ['Shea Butter', 'Glycerin', 'Vitamin E'],
    visible: true,
  },
];

export let deliveryOptions = [
  { id: 'pep-3-5', name: 'PEP', estimate: '3-5 days', price: 11000, active: true },
  { id: 'pep-7-9', name: 'PEP', estimate: '7-9 days', price: 6000, active: true },
  { id: 'aramex', name: 'Aramex door-to-door', estimate: 'Door-to-door', price: 11900, active: true },
];
export const setDeliveryOptions = (next) => { deliveryOptions = next; };

// --- Orders ---------------------------------------------------------------

const customers = [
  ['Naledi Dlamini', 'naledi@example.com', '082 555 0101'],
  ['Johan van der Merwe', 'johan@example.com', '082 555 0102'],
  ['Ayanda Zulu', 'ayanda@example.com', '082 555 0103'],
  ['Priya Naidoo', 'priya@example.com', '082 555 0104'],
  ['Sipho Mkhize', 'sipho@example.com', '082 555 0105'],
  ['Lerato Motsepe', 'lerato@example.com', '082 555 0106'],
  ['Thabo Ndlovu', 'thabo@example.com', '082 555 0107'],
  ['Zanele Khumalo', 'zanele@example.com', '082 555 0108'],
  ['Mandla Sithole', 'mandla@example.com', '082 555 0109'],
];

// [orderNumber, daysAgo, customerIndex, [[productId, qty], ...], payment, fulfilment, deliveryId]
const orderSeed = [
  [1043, 0, 0, [['turmeric-scrub', 1], ['body-lotion', 1]], 'paid', 'new', 'pep-3-5'],
  [1042, 1, 1, [['charcoal-scrub', 1]], 'pending', 'none', 'pep-7-9'],
  [1041, 2, 2, [['soap', 1], ['tissue-oil', 1], ['body-lotion', 1]], 'paid', 'shipped', 'aramex'],
  [1040, 3, 3, [['turmeric-scrub', 1]], 'failed', 'none', 'pep-7-9'],
  [1039, 4, 4, [['soap', 1], ['tissue-oil', 1]], 'paid', 'delivered', 'aramex'],
  [1038, 5, 5, [['body-lotion', 1]], 'pending', 'none', 'pep-3-5'],
  [1037, 6, 6, [['turmeric-scrub', 2], ['charcoal-scrub', 1]], 'paid', 'shipped', 'pep-3-5'],
  [1036, 7, 7, [['tissue-oil', 1]], 'paid', 'delivered', 'pep-7-9'],
  [1035, 8, 8, [['charcoal-scrub', 1], ['body-lotion', 1]], 'pending', 'none', 'pep-7-9'],
];

const buildOrder = ([num, ago, customerIdx, lines, payment, status, deliveryId]) => {
  const [name, email, phone] = customers[customerIdx];
  const delivery = deliveryOptions.find((d) => d.id === deliveryId);
  const items = lines.map(([productId, quantity]) => {
    const p = products.find((x) => x.id === productId);
    return {
      productId,
      name: p.name,
      size: p.size,
      shortDescription: p.shortDescription,
      image: p.image,
      price: p.price,
      quantity,
    };
  });
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const createdAt = daysAgo(ago, 9 + (num % 8), (num * 7) % 60);

  return {
    id: `GLD-${num}`,
    createdAt,
    customer: { name, email, phone },
    address: {
      street: `${10 + customerIdx} Jacaranda Street`,
      suburb: 'Hatfield',
      city: 'Pretoria',
      province: 'Gauteng',
      postalCode: '0083',
      storeLocation: delivery.name === 'PEP' ? 'Hatfield Plaza PEP' : null,
    },
    items,
    deliveryName: delivery.name,
    deliveryPrice: delivery.price,
    subtotal,
    total: subtotal + delivery.price,
    payment: {
      status: payment,
      method: 'PayFast (Sandbox)',
      reference: `PSK-${88000 + num}`,
      paidAt: payment === 'paid' ? createdAt : null,
    },
    status,
    courier: status === 'shipped' || status === 'delivered' ? delivery.name : null,
    trackingNumber: status === 'shipped' || status === 'delivered' ? `TRK-${num}` : null,
    trackingUrl: null,
    history: status === 'none' ? [] : [{ status: 'new', at: createdAt }],
  };
};

export const orders = orderSeed.map(buildOrder);
