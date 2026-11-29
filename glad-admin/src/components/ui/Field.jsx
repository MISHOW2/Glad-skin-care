// Label + input wrapper. `as` can be 'input' (default), 'textarea' or 'select'.
export default function Field({ label, required, error, hint, as = 'input', children, className = '', ...rest }) {
  const Control = as;
  return (
    <div className={`field ${error ? 'field--error' : ''} ${className}`}>
      {label && (
        <label className="field__label">
          {label} {required && <span className="field__required">*</span>}
        </label>
      )}
      <Control className="field__control" required={required} {...rest}>
        {children}
      </Control>
      {error && <p className="field__error">{error}</p>}
      {hint && !error && <p className="field__hint">{hint}</p>}
    </div>
  );
}
