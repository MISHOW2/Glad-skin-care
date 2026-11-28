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