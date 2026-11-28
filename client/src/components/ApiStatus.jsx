export default function ApiStatus({ loading, error, onRetry, loadingMessage }) {
  if (error) {
    return (
      <div className="api-status" role="alert">
        <p>Unable to load this information: {error}</p>
        <button type="button" className="btn outline" onClick={onRetry}>Try again</button>
      </div>
    )
  }
  return loading ? <p className="api-status" role="status">{loadingMessage}</p> : null
}
