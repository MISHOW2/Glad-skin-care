import { deliveryOptions } from '../../data/delivery'
import { formatPrice } from '../../utils'

export default function DeliveryOptions({ selected, onSelect }) {
  return (
    <div className="options">
      {deliveryOptions.map((o) => (
        <label key={o.id} className={`option ${selected === o.id ? 'active' : ''}`}>
          <input type="radio" name="delivery" value={o.id} required
            checked={selected === o.id} onChange={() => onSelect(o.id)} />
          <span><b>{o.name}</b><small>{o.estimate}</small></span>
          <b>{formatPrice(o.price)}</b>
        </label>
      ))}
    </div>
  )
}
