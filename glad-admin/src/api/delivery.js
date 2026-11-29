import { USE_MOCK, request, simulate } from './client.js';
import { deliveryOptions, setDeliveryOptions } from '../data/mockDb.js';

// Expected API:
//   GET /delivery -> DeliveryOption[]          (you already have this)
//   PUT /delivery  DeliveryOption[] -> DeliveryOption[]
//
// The admin API returns delivery prices as integer cents.

export async function getDeliveryOptions() {
  if (!USE_MOCK) return request('/delivery');
  return simulate(deliveryOptions);
}

export async function saveDeliveryOptions(options) {
  if (!USE_MOCK) return request('/delivery', { method: 'PUT', body: options });
  setDeliveryOptions(options);
  return simulate(options);
}
