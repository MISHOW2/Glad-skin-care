import Toggle from '../../components/ui/Toggle.jsx';

// One editable delivery option. `option.price` is a rands string while editing.
export default function DeliveryRow({ option, onChange }) {
  const update = (field) => (e) => onChange({ ...option, [field]: e.target.value });

  return (
    <div className="delivery-row card">
      <label className="delivery-row__field">
        <span className="field__label">Name</span>
        <input className="field__control" value={option.name} onChange={update('name')} />
      </label>
      <label className="delivery-row__field">
        <span className="field__label">Estimated time</span>
        <input className="field__control" value={option.estimate} onChange={update('estimate')} />
      </label>
      <label className="delivery-row__field delivery-row__field--price">
        <span className="field__label">Price (R)</span>
        <input className="field__control" type="number" min="0" step="0.01" inputMode="decimal" value={option.price} onChange={update('price')} />
      </label>

      <div className="delivery-row__active">
        <span className="field__label">Active</span>
        <Toggle checked={option.active} onChange={(active) => onChange({ ...option, active })} label={`${option.name} active`} />
      </div>

    </div>
  );
}
