import type { HTMLAttributes, ReactNode } from 'react';
import './ui.css';

export type BadgeVariant = 'default' | 'dark' | 'new' | 'yellow' | 'green' | 'outline';
export type BadgeSize = 'sm' | 'md';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  icon?: ReactNode;
}

export function Badge({
  variant = 'default',
  size = 'sm',
  dot = false,
  icon,
  className = '',
  children,
  ...rest
}: BadgeProps) {
  const classes = ['mosa-badge', `mosa-badge--${variant}`, `mosa-badge--${size}`, className]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes} {...rest}>
      {dot && <span className="mosa-live-dot" aria-hidden="true" />}
      {icon}
      {children}
    </span>
  );
}
