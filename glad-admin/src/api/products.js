import { USE_MOCK, request, simulate } from './client.js';
import { products } from '../data/mockDb.js';

// Expected API:
//   GET   /products           -> Product[]            (you already have this)
//   GET   /products/:id       -> Product              (you already have this)
//   POST  /products           -> Product
//   PUT   /products/:id       -> Product
//   PATCH /products/:id       { visible } -> Product

export async function getProducts() {
  if (!USE_MOCK) return request('/products');
  return simulate(products);
}

export async function getProduct(id) {
  if (!USE_MOCK) return request(`/products/${id}`);
  const found = products.find((p) => p.id === id);
  if (!found) throw new Error('Product not found');
  return simulate(found);
}

export async function saveProduct(product) {
  const isNew = !product.id;
  if (!USE_MOCK) {
    return isNew
      ? request('/products', { method: 'POST', body: product })
      : request(`/products/${product.id}`, { method: 'PUT', body: product });
  }

  if (isNew) {
    const created = {
      ...product,
      id: product.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-'),
      visible: true,
    };
    products.push(created);
    return simulate(created);
  }
  const index = products.findIndex((p) => p.id === product.id);
  products[index] = { ...products[index], ...product };
  return simulate(products[index]);
}

export async function setProductVisibility(id, visible) {
  if (!USE_MOCK) return request(`/products/${id}`, { method: 'PATCH', body: { visible } });
  const product = products.find((p) => p.id === id);
  product.visible = visible;
  return simulate(product, 200);
}
