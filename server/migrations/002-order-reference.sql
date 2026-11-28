BEGIN;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS order_reference TEXT;

DO $$
DECLARE
  target_order RECORD;
  digits INTEGER := 7;
  suffix TEXT;
  candidate TEXT;
  used_count BIGINT;
  digit_index INTEGER;
BEGIN
  FOR target_order IN
    SELECT id
    FROM orders
    WHERE order_reference IS NULL
    ORDER BY random()
  LOOP
    LOOP
      SELECT count(*)
      INTO used_count
      FROM orders
      WHERE order_reference ~ ('^GZA[0-9]{' || digits || '}$');

      IF used_count >= power(10::numeric, digits) THEN
        digits := digits + 1;
        CONTINUE;
      END IF;

      suffix := '';
      FOR digit_index IN 1..digits LOOP
        suffix := suffix || floor(random() * 10)::INTEGER::TEXT;
      END LOOP;
      candidate := 'GZA' || suffix;

      EXIT WHEN NOT EXISTS (
        SELECT 1
        FROM orders
        WHERE order_reference = candidate
      );
    END LOOP;

    UPDATE orders
    SET order_reference = candidate
    WHERE id = target_order.id;
  END LOOP;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS orders_order_reference_unique
  ON orders (order_reference);

ALTER TABLE orders
  ALTER COLUMN order_reference SET NOT NULL;

COMMIT;
