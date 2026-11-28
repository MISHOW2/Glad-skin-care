export const products = [
  {
    id: 'soap',
    name: 'Natural Soap',
    price: 6000,
    size: '100g',
    image: '/images/soap.jpg',
    largeImage: '/images/soap-large.jpg',

    shortDescription: 'Gently cleanses and nourishes.',
    description:
      'A handcrafted soap made with natural ingredients that cleanse while helping maintain skin moisture.',

    ingredients: [
      'Coconut Oil',
      'Olive Oil',
      'Shea Butter'
    ],

    category: 'soap',
    featured: true
  },

  {
    id: 'turmeric-scrub',
    name: 'Turmeric Body Scrub',
    price: 18000,
    size: '250ml',
    image: '/images/turmeric-scrub.jpg',
    largeImage: '/images/turmeric-scrub-large.jpg',

    shortDescription: 'Exfoliates for smoother skin.',
    description:
      'An exfoliating scrub formulated to leave skin feeling refreshed and smooth.',

    ingredients: [
      'Turmeric',
      'Sugar',
      'Vitamin E'
    ],

    category: 'scrub',
    featured: true
  },
  {
    id: 'tissue-oil',
    name: 'Tissue Oil',
    price: 15000,
    size: '100 ml',
    image: '/images/tissue-oil.jpg',
    largeImage: '/images/tissue-oil-large.jpg',
    shortDescription: 'Helps improve skin elasticity.',
    description: 'A lightweight, nourishing oil for soft, radiant skin.',
    ingredients: ['Jojoba Oil', 'Vitamin E', 'Sweet Almond Oil', 'Argan Oil', 'Essential Oils'],
    category: 'oil',
    featured: true
  },
  {
    id: 'charcoal-scrub',
    name: 'Charcoal Body Scrub',
    price: 18000,
    size: '250 ml',
    image: '/images/charcoal-scrub.jpg',
    largeImage: '/images/charcoal-scrub-large.jpg',
    shortDescription: 'Draws out impurities.',
    description: 'A charcoal exfoliating scrub that leaves skin feeling refreshed.',
    ingredients: [],
    category: 'scrub',
    featured: true
  },
  {
    id: 'body-lotion',
    name: 'Body Lotion',
    price: 16000,
    size: '250 ml',
    image: '/images/body-lotion.jpg',
    largeImage: '/images/body-lotion-large.jpg',
    shortDescription: 'Locks in moisture all day.',
    description: 'A nourishing daily lotion that helps keep skin soft and hydrated.',
    ingredients: [],
    category: 'lotion',
    featured: true
  }
];


// data/deliveryOptions.js
export const deliveryOptions = [
  { id: 'pep-3-5-days', name: 'PEP', estimate: '3–5 days', price: 11000 },
  { id: 'aramex-door-to-door', name: 'Aramex door-to-door', estimate: 'Delivery to your door', price: 11900 },
  { id: 'pep-7-9-days', name: 'PEP', estimate: '7–9 days', price: 6000 },
]


export const orders = [
  {
  "items": [
    {
      "productId": "tissue-oil",
      "quantity": 2
    },
    {
      "productId": "soap",
      "quantity": 1
    }
  ],
  "deliveryId": "pep-3-5-days",
  "contact": {
    "name": "John Doe",
    "phone": "0821234567"
  },
  "address": {
    "street": "123 Main Road",
    "city": "Pretoria"
  }
},
]