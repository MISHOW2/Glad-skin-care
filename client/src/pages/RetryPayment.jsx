import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { startPaymentRetry } from '../api'
import { submitPaymentForm } from '../utils/submitPaymentForm'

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
          window.sessionStorage.setItem(
            `payment-retry:${result.orderNumber}`,
            result.retryToken
          )
        } catch (storageError) {
          console.warn('Could not store the next payment retry token.', storageError)
        }
        submitPaymentForm(result.payment)
      })
      .catch((requestError) => {
        setError(requestError instanceof Error
          ? requestError.message
          : 'Unable to restart PayFast payment.')
      })
  }, [token])

  return (
    <div className="container">
      <h1>Try payment again</h1>
      {error
        ? <p role="alert">{error}</p>
        : <p role="status">Preparing your secure PayFast sandbox checkout…</p>}
      {error && <Link to="/contact" className="btn pill">Contact us</Link>}
    </div>
  )
}
