// Single source of truth for order statuses. `tone` maps to a CSS class in ui.css.

export const FULFILMENT_STATUSES = [
  { value: 'none', label: 'None', tone: 'none' },
  { value: 'new', label: 'New', tone: 'new' },
  { value: 'packing', label: 'Packing', tone: 'packing' },
  { value: 'shipped', label: 'Shipped', tone: 'shipped' },
  { value: 'delivered', label: 'Delivered', tone: 'delivered' },
  { value: 'cancelled', label: 'Cancelled', tone: 'cancelled' },
];

// The happy path shown in the order timeline (cancelled sits outside it)
export const FULFILMENT_FLOW = ['new', 'packing', 'shipped', 'delivered'];

export const PAYMENT_STATUSES = [
  { value: 'paid', label: 'Paid', tone: 'paid' },
  { value: 'pending', label: 'Pending', tone: 'pending' },
  { value: 'failed', label: 'Failed', tone: 'failed' },
];

export const getStatusMeta = (type, value) => {
  const list = type === 'payment' ? PAYMENT_STATUSES : FULFILMENT_STATUSES;
  return list.find((s) => s.value === value) || { label: value || 'None', tone: 'none' };
};
