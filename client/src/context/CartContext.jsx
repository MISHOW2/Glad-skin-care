import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useApiData } from './ApiDataContext'

const CartContext = createContext(null)
const KEY = 'glad-cart'
const MAX_QTY = 20
const clamp = (n) => Math.min(MAX_QTY, Math.max(1, n))

// Only ids and quantities are stored, so prices are never read from the browser's saved data.
function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(saved)
      ? saved.filter((i) => typeof i.id === 'string' && Number.isInteger(i.quantity) && i.quantity > 0)
      : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const { products, productsLoading, productsError } = useApiData()
  const [items, setItems] = useState(loadCart)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* storage unavailable */ }
  }, [items])

  useEffect(() => {
    if (productsLoading || productsError) return
    const productIds = new Set(products.map((product) => product.id))
    setItems((current) => current.filter((item) => productIds.has(item.id)))
  }, [products, productsLoading, productsError])

  const addItem = (id, quantity = 1) =>
    setItems((prev) =>
      prev.some((i) => i.id === id)
        ? prev.map((i) => (i.id === id ? { ...i, quantity: clamp(i.quantity + quantity) } : i))
        : [...prev, { id, quantity: clamp(quantity) }]
    )
  const setQuantity = (id, quantity) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, quantity: clamp(quantity) } : i)))
  const removeItem = (id) => setItems((prev) => prev.filter((i) => i.id !== id))
  const clearCart = useCallback(() => setItems([]), [])

  const lines = items.flatMap((item) => {
    const product = products.find((candidate) => candidate.id === item.id)
    return product ? [{ ...product, quantity: item.quantity }] : []
  })
  const count = lines.reduce((n, l) => n + l.quantity, 0)
  const subtotal = lines.reduce((n, l) => n + l.price * l.quantity, 0)

  return (
    <CartContext.Provider value={{ lines, count, subtotal, addItem, setQuantity, removeItem, clearCart }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
