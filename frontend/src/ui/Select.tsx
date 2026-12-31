import { useId, type SelectHTMLAttributes } from 'react';
import './ui.css';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options?: SelectOption[];
}

export function Select({
  label,
  hint,
  error,
  options,
  id,
  className = '',
  children,
  ...rest
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  const selectClasses = ['mosa-select', error ? 'mosa-select--error' : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="mosa-field">
      {label && (
        <label htmlFor={selectId} className="mosa-field__label">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={selectClasses}
        aria-invalid={Boolean(error) || undefined}
        {...rest}
      >
        {options
          ? options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))
          : children}
      </select>
      {error ? (
        <span className="mosa-field__error">{error}</span>
      ) : hint ? (
        <span className="mosa-field__hint">{hint}</span>
      ) : null}
    </div>
  );
}
