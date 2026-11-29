import { useState } from 'react';
import Icon from '../../components/ui/Icon.jsx';
import Toggle from '../../components/ui/Toggle.jsx';

// One editable delivery option. `option.price` is a rands string while editing.
export default function DeliveryRow({ option, isFirst, isLast, onChange, onMove, onRemove }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const update = (field) => (e) => onChange({ ...option, [field]: e.target.value });

  return (
    <div className="delivery-row card">
      <span className="delivery-row__grip" aria-hidden="true"><Icon name="grip" /></span>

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
        <input className="field__control" inputMode="decimal" value={option.price} onChange={update('price')} />
      </label>

      <div className="delivery-row__active">
        <span className="field__label">Active</span>
        <Toggle checked={option.active} onChange={(active) => onChange({ ...option, active })} label={`${option.name} active`} />
      </div>

      <div className="menu">
        <button className="icon-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="More options">
          <Icon name="dots" />
        </button>
        {menuOpen && (
          <div className="menu__list" onMouseLeave={() => setMenuOpen(false)}>
            <button disabled={isFirst} onClick={() => { onMove(-1); setMenuOpen(false); }}>Move up</button>
            <button disabled={isLast} onClick={() => { onMove(1); setMenuOpen(false); }}>Move down</button>
            <button className="menu__danger" onClick={onRemove}>Remove</button>
          </div>
        )}
      </div>
    </div>
  );
}
