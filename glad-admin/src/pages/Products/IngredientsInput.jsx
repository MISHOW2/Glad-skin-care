import { useState } from 'react';
import Icon from '../../components/ui/Icon.jsx';
import Button from '../../components/ui/Button.jsx';

// Chips + "Add an ingredient…" input. `value` is a string[]; `onChange` gets the new array.
export default function IngredientsInput({ value, onChange, error }) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const name = draft.trim();
    if (!name || value.some((v) => v.toLowerCase() === name.toLowerCase())) return;
    onChange([...value, name]);
    setDraft('');
  };

  return (
    <div className={`field ${error ? 'field--error' : ''}`}>
      <label className="field__label">Ingredients <span className="field__required">*</span></label>
      <div className="chips">
        {value.map((item) => (
          <span key={item} className="chip">
            {item}
            <button type="button" onClick={() => onChange(value.filter((v) => v !== item))} aria-label={`Remove ${item}`}>
              <Icon name="x" size={12} />
            </button>
          </span>
        ))}
      </div>
      <div className="chips__add">
        <input
          className="field__control"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder="Add an ingredient…"
        />
        <Button type="button" variant="outline" onClick={add}>Add</Button>
      </div>
      {error && <p className="field__error">{error}</p>}
    </div>
  );
}
