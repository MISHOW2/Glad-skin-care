BEGIN;

INSERT INTO products (
  id,
  name,
  size,
  price,
  short_description,
  description,
  ingredients,
  active,
  image_url
) VALUES
  (
    'soap',
    'Natural Soap Bar',
    '100g',
    8900,
    'Gently cleanses and nourishes.',
    'A handcrafted soap made with natural ingredients that cleanse while helping maintain skin moisture.',
    ARRAY['Coconut Oil', 'Olive Oil', 'Shea Butter'],
    TRUE,
    NULL
  ),
  (
    'turmeric-scrub',
    'Turmeric Body Scrub',
    '100ml',
    12900,
    'Exfoliates for smoother skin.',
    'An exfoliating scrub formulated to leave skin feeling refreshed and smooth.',
    ARRAY['Turmeric', 'Sugar', 'Vitamin E'],
    TRUE,
    NULL
  ),
  (
    'tissue-oil',
    'Tissue Oil',
    '100ml',
    14900,
    'Helps improve skin elasticity.',
    'A lightweight, fast-absorbing oil that deeply nourishes and helps improve skin elasticity.',
    ARRAY['Jojoba Oil', 'Vitamin E', 'Sweet Almond Oil', 'Argan Oil', 'Essential Oils'],
    TRUE,
    NULL
  ),
  (
    'charcoal-scrub',
    'Charcoal Body Scrub',
    '100ml',
    13900,
    'Draws out impurities.',
    'A detoxifying scrub with activated charcoal that lifts away dirt and impurities.',
    ARRAY['Activated Charcoal', 'Sugar', 'Coconut Oil'],
    FALSE,
    NULL
  ),
  (
    'body-lotion',
    'Body Lotion',
    '100ml',
    16900,
    'Locks in moisture all day.',
    'A rich, creamy lotion that keeps skin soft and hydrated throughout the day.',
    ARRAY['Shea Butter', 'Glycerin', 'Vitamin E'],
    TRUE,
    NULL
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO delivery_options (id, name, estimate, price, active) VALUES
  ('pep-3-5', 'PEP', '3-5 days', 11000, TRUE),
  ('pep-7-9', 'PEP', '7-9 days', 6000, TRUE),
  ('aramex', 'Aramex door-to-door', 'Door-to-door', 11900, TRUE)
ON CONFLICT (id) DO NOTHING;

COMMIT;
