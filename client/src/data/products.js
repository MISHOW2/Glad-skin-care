// Temporary data until the API exists. Prices are in cents.
// CONFIRM with the customer: soap and charcoal scrub prices/sizes are placeholders,
// as are all ingredient lists except Tissue Oil.
export const products = [
  { id: 'soap', name: 'Natural Soap', size: '100 g', price: 6000, image: '/images/soap.jpg',
    short: 'Gently cleanses and nourishes.', ingredients: [] },
  { id: 'turmeric-scrub', name: 'Turmeric Body Scrub', size: '250 ml', price: 18000, image: '/images/turmeric-scrub.jpg',
    short: 'Exfoliates for smoother skin.', ingredients: [] },
  { id: 'tissue-oil', name: 'Tissue Oil', size: '100 ml', price: 15000, image: '/images/tissue-oil.jpg',
    largeImage: '/images/tissue-oil-large.jpg',
    short: 'Helps improve skin elasticity.', description: 'A lightweight, nourishing oil for soft, radiant skin.',
    ingredients: ['Jojoba Oil', 'Vitamin E', 'Sweet Almond Oil', 'Argan Oil', 'Essential Oils'] },
  { id: 'charcoal-scrub', name: 'Charcoal Body Scrub', size: '250 ml', price: 18000, image: '/images/charcoal-scrub.jpg',
    short: 'Draws out impurities.', ingredients: [] },
  { id: 'body-lotion', name: 'Body Lotion', size: '250 ml', price: 16000, image: '/images/body-lotion.jpg',
    short: 'Locks in moisture all day.', ingredients: [] },
]

export const findProduct = (id) => products.find((p) => p.id === id)
