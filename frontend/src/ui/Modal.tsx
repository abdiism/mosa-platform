import { useEffect, useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import './ui.css';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  size?: ModalSize;
  footer?: ReactNode;
  closeLabel?: string;
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  size = 'md',
  footer,
  closeLabel = 'Close modal',
  children,
}: ModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="mosa-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`mosa-modal-dialog mosa-modal-dialog--${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
      >
        {(title || subtitle) && (
          <div className="mosa-modal-header">
            <div>
              {title && (
                <h2 id={titleId} className="mosa-modal-title">
                  {title}
                </h2>
              )}
              {subtitle && <p className="mosa-modal-subtitle">{subtitle}</p>}
            </div>
            <button
              type="button"
              className="mosa-modal-close"
              onClick={onClose}
              aria-label={closeLabel}
            >
              <X size={16} />
            </button>
          </div>
        )}
        <div className="mosa-modal-body">{children}</div>
        {footer && <div className="mosa-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
