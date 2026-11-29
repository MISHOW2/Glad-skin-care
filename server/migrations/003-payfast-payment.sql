BEGIN;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS payfast_reference TEXT,
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;

UPDATE orders
SET payfast_reference = order_reference
WHERE payfast_reference IS NULL;

UPDATE orders
SET paid_at = created_at
WHERE paid_at IS NULL
  AND status IN ('paid', 'packing', 'shipped', 'delivered');

CREATE UNIQUE INDEX IF NOT EXISTS orders_payfast_reference_unique
  ON orders (payfast_reference);

ALTER TABLE orders
  ALTER COLUMN payfast_reference SET NOT NULL;

COMMIT;
