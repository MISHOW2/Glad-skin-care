BEGIN;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS delivery_name TEXT;

UPDATE orders o
SET delivery_name = d.name
FROM delivery_options d
WHERE o.delivery_option_id = d.id
  AND o.delivery_name IS NULL;

ALTER TABLE orders
  ALTER COLUMN delivery_name SET NOT NULL;

ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS product_name TEXT,
  ADD COLUMN IF NOT EXISTS product_size TEXT,
  ADD COLUMN IF NOT EXISTS product_short_description TEXT,
  ADD COLUMN IF NOT EXISTS product_image TEXT;

UPDATE order_items oi
SET product_name = p.name,
    product_size = p.size,
    product_short_description = p.short_description,
    product_image = p.image_url
FROM products p
WHERE oi.product_id = p.id
  AND oi.product_name IS NULL;

ALTER TABLE order_items
  ALTER COLUMN product_name SET NOT NULL,
  ALTER COLUMN product_size SET NOT NULL,
  ALTER COLUMN product_short_description SET NOT NULL;

COMMIT;
