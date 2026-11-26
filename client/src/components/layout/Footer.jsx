import { Link } from 'react-router-dom'

// Social icons are left out until the customer sends the real account links.
export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-row">
        <img src="/images/logo.jpg" alt="" className="logo small" />
        <em>Healthy Skin. Confident You.</em>
        <span>Natural care for a brighter tomorrow.</span>
        <span><Link to="/about">About</Link> | <Link to="/contact">Contact</Link></span>
        <span>© {new Date().getFullYear()} Glad Skincare. All rights reserved.</span>
      </div>
    </footer>
  )
}
