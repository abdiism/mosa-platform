import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import './ui.css';

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  durationMs?: number;
}

interface ToastItem extends ToastInput {
  id: string;
  variant: ToastVariant;
}

export interface ToastContextValue {
  showToast: (input: ToastInput) => string;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_ICONS: Record<ToastVariant, ReactNode> = {
  success: <CheckCircle2 size={16} color="var(--status-green)" />,
  error: <AlertCircle size={16} color="var(--status-red)" />,
  warning: <TriangleAlert size={16} color="var(--status-amber)" />,
  info: <Info size={16} color="var(--text-primary)" />,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description, variant = 'info', durationMs = 4200 }: ToastInput): string => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const next: ToastItem = { id, title, description, variant };
      setToasts((prev) => [...prev.slice(-3), next]);

      if (durationMs > 0 && typeof window !== 'undefined') {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, durationMs);
      }
      return id;
    },
    [],
  );

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="mosa-toast-stack" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div key={toast.id} className={`mosa-toast mosa-toast--${toast.variant}`} role="status">
            <div className="mosa-toast__body">
              <span style={{ marginTop: 1, flexShrink: 0 }}>{VARIANT_ICONS[toast.variant]}</span>
              <div style={{ minWidth: 0 }}>
                <div className="mosa-toast__title">{toast.title}</div>
                {toast.description && <div className="mosa-toast__desc">{toast.description}</div>}
              </div>
            </div>
            <button
              type="button"
              className="mosa-toast__close"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside a ToastProvider');
  }
  return ctx;
}
