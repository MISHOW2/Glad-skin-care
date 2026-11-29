import { Link } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import CartIcon from '../cart/CartIcon'

const logoUrl = 'https://res.cloudinary.com/dijnv3tln/image/upload/v1795949540/logo.jpg'

export default function Header() {
  const { count } = useCart()
  return (
    <header className="header">
      <div className="container header-row">
        <Link to="/"><img src={logoUrl} alt="Glad Skincare" className="logo" /></Link>
        <nav>
          <Link to="/#shop">Shop</Link>
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/cart" className="cart-link" aria-label={`Cart, ${count} items`}>
            <CartIcon />
            {count > 0 && <span className="badge">{count}</span>}
          </Link>
        </nav>
      </div>
    </header>
  )
}
