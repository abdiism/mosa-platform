import type { HTMLAttributes } from 'react';
import './ui.css';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  dashed?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function Card({
  interactive = false,
  dashed = false,
  padding = 'md',
  className = '',
  children,
  ...rest
}: CardProps) {
  const classes = [
    'mosa-card',
    interactive ? 'mosa-card--interactive' : '',
    dashed ? 'mosa-card--dashed' : '',
    `mosa-card--pad-${padding}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} {...rest}>
      {children}
    </div>
  );
}
