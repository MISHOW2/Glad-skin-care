import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { startPaymentRetry } from '../api'

export default function RetryPayment() {
  const { token } = useParams()
  const started = useRef(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (started.current) return
    started.current = true

    startPaymentRetry(token)
      .then((result) => {
        try {
          window.sessionStorage.removeItem(`payment-retry:${result.orderNumber}`)
        } catch (storageError) {
          console.warn('Could not remove the payment retry token from session storage.', storageError)
        }
        window.location.replace(result.authorizationUrl)
      })
      .catch((requestError) => {
        setError(requestError instanceof Error
          ? requestError.message
          : 'Unable to restart payment.')
      })
  }, [token])

  return (
    <div className="container">
      <h1>Try payment again</h1>
      {error
        ? <p role="alert">{error}</p>
        : <p role="status">Preparing your secure Paystack checkout…</p>}
      {error && <Link to="/contact" className="btn pill">Contact us</Link>}
    </div>
  )
}
