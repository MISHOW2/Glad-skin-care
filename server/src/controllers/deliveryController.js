import { deliveryOptions } from "../data/db.js";

export function getDeliveryOptions(req, res) {
  const formattedOptions = deliveryOptions.map(option => ({
    ...option,
    price: (option.price / 100).toFixed(2)
  }));

  res.json(formattedOptions);
}