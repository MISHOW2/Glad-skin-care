import { useEffect } from 'react';
import Icon from './Icon.jsx';
import Button from './Button.jsx';

// Generic confirmation dialog (used for "Cancel order?" etc.)
export default function Modal({
  open,
  title,
  children,
  onClose,
  onConfirm,
  confirmLabel = 'Confirm',
  cancelLabel = 'Keep',
  loading = false,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button className="modal__close" onClick={onClose} aria-label="Close">
          <Icon name="x" size={18} />
        </button>
        <span className="modal__icon">
          <Icon name="alert" size={22} />
        </span>
        <h3>{title}</h3>
        <div className="modal__body">{children}</div>
        <div className="modal__actions">
          <Button variant="outline" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
