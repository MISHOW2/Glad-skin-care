import Field from '../../components/ui/Field.jsx';
import ProductThumb from '../../components/ui/ProductThumb.jsx';

function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export default function ImageUrlField({ value, name, onChange, error }) {
  const preview = value && isHttpsUrl(value) ? value : '';

  return (
    <div className="image-url-field">
      <label className="field__label">Product Image</label>
      <div className="image-url-field__preview">
        <ProductThumb src={preview} name={name} size={280} />
      </div>
      <Field
        label="Image URL"
        type="url"
        inputMode="url"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="https://example.com/image.jpg"
        hint="Use an HTTPS image URL."
        error={error}
      />
    </div>
  );
}
