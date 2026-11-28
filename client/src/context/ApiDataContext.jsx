import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { getDeliveryOptions, getProducts } from '../api'
import { productPresentation } from '../data/productPresentation'

const ApiDataContext = createContext(null)

function useResource(fetchResource) {
  const [attempt, setAttempt] = useState(0)
  const [resource, setResource] = useState({ data: [], loading: true, error: '' })

  useEffect(() => {
    const controller = new AbortController()
    setResource((current) => ({ ...current, loading: true, error: '' }))

    async function load() {
      try {
        const data = await fetchResource(controller.signal)
        if (!controller.signal.aborted) setResource({ data, loading: false, error: '' })
      } catch (error) {
        if (!controller.signal.aborted) {
          setResource((current) => ({
            ...current,
            loading: false,
            error: error instanceof Error ? error.message : 'Unable to load data.'
          }))
        }
      }
    }

    load()
    return () => controller.abort()
  }, [attempt, fetchResource])

  const retry = useCallback(() => setAttempt((current) => current + 1), [])
  return { ...resource, retry }
}

export function ApiDataProvider({ children }) {
  const productResource = useResource(getProducts)
  const deliveryResource = useResource(getDeliveryOptions)
  const products = productResource.data.map((product) => ({
    ...productPresentation[product.id],
    ...product,
    ingredients: productPresentation[product.id]?.ingredients ?? []
  }))

  return (
    <ApiDataContext.Provider value={{
      products,
      productsLoading: productResource.loading,
      productsError: productResource.error,
      retryProducts: productResource.retry,
      deliveryOptions: deliveryResource.data,
      deliveryLoading: deliveryResource.loading,
      deliveryError: deliveryResource.error,
      retryDelivery: deliveryResource.retry
    }}>
      {children}
    </ApiDataContext.Provider>
  )
}

export function useApiData() {
  const context = useContext(ApiDataContext)
  if (!context) throw new Error('useApiData must be used within ApiDataProvider.')
  return context
}
