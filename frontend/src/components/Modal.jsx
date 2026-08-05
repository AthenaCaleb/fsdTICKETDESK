/**
 * Generic modal shell reused for every dialog in the app (create ticket,
 * assign ticket, confirm-delete) - callers supply the body via children and
 * their own action buttons via `footer`, so this component only owns the
 * overlay/panel/close mechanics, never any form-specific logic.
 */
export default function Modal({ title, isOpen, onClose, children, footer }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div className="modal-panel" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            &times;
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
