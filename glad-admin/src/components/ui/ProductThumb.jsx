import { useState } from 'react';
import { ASSET_URL } from '../../api/client.js';

// Shows the product image, or a tidy placeholder if it's missing / fails to load.
export default function ProductThumb({ src, name, size = 56 }) {
  const [failed, setFailed] = useState(false);
  const url = src?.startsWith('http') || src?.startsWith('blob:') || src?.startsWith('data:') ? src : `${ASSET_URL}${src}`;

  if (!src || failed) {
    return (
      <span className="thumb thumb--placeholder" style={{ width: size, height: size }}>
        {name?.[0] || '?'}
      </span>
    );
  }
  return (
    <img
      className="thumb"
      style={{ width: size, height: size }}
      src={url}
      alt={name}
      onError={() => setFailed(true)}
    />
  );
}
