import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="container narrow">
      <h1>Page not found</h1>
      <Link to="/" className="btn">Back home</Link>
    </div>
  )
}
