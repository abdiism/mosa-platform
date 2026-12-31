import type { ReactNode } from 'react';
import { SearchX } from 'lucide-react';
import './ui.css';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`mosa-empty-state ${className}`.trim()}>
      <div className="mosa-empty-state__icon">{icon ?? <SearchX size={20} />}</div>
      <h3 className="mosa-empty-state__title">{title}</h3>
      {description && <p className="mosa-empty-state__desc">{description}</p>}
      {action && <div className="mosa-empty-state__action">{action}</div>}
    </div>
  );
}
