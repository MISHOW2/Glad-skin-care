export default function Toggle({ checked, onChange, label, labelOn, labelOff }) {
  return (
    <label className="toggle">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={label}
      />
      <span className="toggle__track" />
      {(labelOn || labelOff) && (
        <span className="toggle__label">{checked ? labelOn : labelOff}</span>
      )}
    </label>
  );
}
