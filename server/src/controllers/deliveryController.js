import { deliveryOptions } from '../data/db.js';

export function getDeliveryOptions(req, res) {
  res.json(deliveryOptions);
}