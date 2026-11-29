import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'

export default function Layout() {
  const { pathname, hash } = useLocation()
  const isOrderConfirmation = pathname.startsWith('/order-confirmation/')

  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <div className={isOrderConfirmation ? 'app-shell app-shell--order-confirmation' : undefined}>
      <Header />
      <main><Outlet /></main>
      <Footer compact={isOrderConfirmation} />
    </div>
  )
}
