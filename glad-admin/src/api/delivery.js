import { USE_MOCK, request, simulate } from './client.js';
import { deliveryOptions, setDeliveryOptions } from '../data/mockDb.js';

// Expected API:
//   GET /delivery -> DeliveryOption[]          (you already have this)
//   PUT /delivery  DeliveryOption[] -> DeliveryOption[]
//
// NOTE: your current GET /delivery formats price as a "99.00" string (rands).
// The admin expects cents (number) like the rest of the API. See README.

export async function getDeliveryOptions() {
  if (!USE_MOCK) return request('/delivery');
  return simulate(deliveryOptions);
}

export async function saveDeliveryOptions(options) {
  if (!USE_MOCK) return request('/delivery', { method: 'PUT', body: options });
  setDeliveryOptions(options);
  return simulate(options);
}
