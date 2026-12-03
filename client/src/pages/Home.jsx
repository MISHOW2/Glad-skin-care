import { Link } from 'react-router-dom'
import { useApiData } from '../context/ApiDataContext'
import ApiStatus from '../components/ApiStatus'
import ProductCard from '../components/product/ProductCard'

export default function Home() {
  const { products, productsLoading, productsError, retryProducts } = useApiData()

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <p className="kicker">Pure ingredients · Kinder skin · A brighter you</p>
          <h1>Natural Care,<br />Every Day</h1>
          <p>Five handmade essentials for healthier, happier skin.</p>
          <Link to="/#shop" className="btn">Shop the Range</Link>
        </div>
        <img src="/images/hero.jpg" alt="The five Glad Skincare products" />
      </section>
      <section id="shop" className="container">
        <h2 className="ruled">The Glad Skincare Range</h2>
        <p className="kicker">Handmade. Thoughtful. Real results.</p>
        {productsError && (
          <ApiStatus loading={false} error={productsError} onRetry={retryProducts} />
        )}
        {productsLoading && (
          <div className="grid product-skeleton-grid" role="status" aria-label="Loading products" aria-busy="true">
            {Array.from({ length: 5 }, (_, index) => (
              <div className="product-skeleton-card" key={index} aria-hidden="true">
                <div className="product-skeleton product-skeleton-image" />
                <div className="product-skeleton product-skeleton-title" />
                <div className="product-skeleton product-skeleton-description" />
                <div className="product-skeleton product-skeleton-price" />
                <div className="product-skeleton product-skeleton-button" />
                <div className="product-skeleton product-skeleton-button" />
              </div>
            ))}
          </div>
        )}
        {!productsLoading && !productsError && (
          products.length > 0
            ? <div className="grid">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
            : <p role="status">No products are available right now.</p>
        )}
      </section>
    </>
  )
}
