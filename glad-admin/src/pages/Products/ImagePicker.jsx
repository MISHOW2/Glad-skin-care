import { useRef } from 'react';
import Icon from '../../components/ui/Icon.jsx';
import ProductThumb from '../../components/ui/ProductThumb.jsx';

const MAX_BYTES = 5 * 1024 * 1024;

// Previews the chosen image. `value` is a URL/path or a data URL.
// NOTE: for a real backend you'll upload the file (multipart) and store the returned URL.
export default function ImagePicker({ value, name, onChange, onError }) {
  const inputRef = useRef(null);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) return onError('Please choose a JPG or PNG image.');
    if (file.size > MAX_BYTES) return onError('That image is over 5MB.');

    const reader = new FileReader();
    reader.onload = () => onChange(reader.result);
    reader.readAsDataURL(file);
  };

  return (
    <div className="image-picker">
      <label className="field__label">Product Image</label>

      <div className="image-picker__preview">
        <ProductThumb src={value} name={name} size={280} />
        {value && (
          <button type="button" className="image-picker__remove" onClick={() => onChange('')} aria-label="Remove image">
            <Icon name="trash" size={18} />
          </button>
        )}
      </div>

      <button type="button" className="image-picker__add" onClick={() => inputRef.current.click()}>
        <Icon name="camera" size={22} />
        {value ? 'Replace image' : 'Add image'}
      </button>
      <input ref={inputRef} type="file" accept="image/png,image/jpeg" hidden onChange={handleFile} />

      <p className="field__hint">Recommended: 1200 x 1200px. JPG or PNG (max 5MB).</p>
    </div>
  );
}
