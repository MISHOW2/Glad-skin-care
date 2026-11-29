import { Link } from 'react-router-dom'

// Social icons are left out until the customer sends the real account links.
const logoUrl = 'https://res.cloudinary.com/dijnv3tln/image/upload/v1795949540/logo.jpg'

export default function Footer({ compact = false }) {
  if (compact) {
    return (
      <footer className="footer confirmation-footer">
        <div className="confirmation-footer-row">
          <span>Glad Skincare</span>
          <nav aria-label="Footer navigation">
            <Link to="/#shop">Shop</Link>
            <Link to="/contact">Contact</Link>
          </nav>
        </div>
      </footer>
    )
  }

  return (
    <footer className="footer">
      <div className="container footer-row">
        <img src={logoUrl} alt="" className="logo small" />
        <em>Healthy Skin. Confident You.</em>
        <span>Natural care for a brighter tomorrow.</span>
        <span><Link to="/about">About</Link> | <Link to="/contact">Contact</Link></span>
        <span>© {new Date().getFullYear()} Glad Skincare. All rights reserved.</span>
      </div>
    </footer>
  )
}
