import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import './ui.css';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
}

export function Input({
  label,
  hint,
  error,
  leftIcon,
  rightSlot,
  id,
  className = '',
  ...rest
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const inputClasses = [
    'mosa-input',
    leftIcon ? 'mosa-input--with-icon' : '',
    rightSlot ? 'mosa-input--with-right' : '',
    error ? 'mosa-input--error' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="mosa-field">
      {label && (
        <label htmlFor={inputId} className="mosa-field__label">
          {label}
        </label>
      )}
      <div className="mosa-field__control-wrap">
        {leftIcon && <span className="mosa-field__icon">{leftIcon}</span>}
        <input id={inputId} className={inputClasses} aria-invalid={Boolean(error) || undefined} {...rest} />
        {rightSlot && <span className="mosa-field__right-slot">{rightSlot}</span>}
      </div>
      {error ? (
        <span className="mosa-field__error">{error}</span>
      ) : hint ? (
        <span className="mosa-field__hint">{hint}</span>
      ) : null}
    </div>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Textarea({
  label,
  hint,
  error,
  id,
  className = '',
  ...rest
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;

  const classes = ['mosa-textarea', error ? 'mosa-textarea--error' : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="mosa-field">
      {label && (
        <label htmlFor={textareaId} className="mosa-field__label">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        className={classes}
        aria-invalid={Boolean(error) || undefined}
        {...rest}
      />
      {error ? (
        <span className="mosa-field__error">{error}</span>
      ) : hint ? (
        <span className="mosa-field__hint">{hint}</span>
      ) : null}
    </div>
  );
}
