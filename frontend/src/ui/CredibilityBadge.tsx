import { ShieldAlert, ShieldCheck } from 'lucide-react';
import './ui.css';

export interface CredibilityBadgeProps {
  score: number;
  label?: string;
  size?: 'sm' | 'md';
  showMax?: boolean;
  className?: string;
}

export function getCredibilityTone(score: number): 'excellent' | 'good' | 'warning' {
  if (score >= 90) return 'excellent';
  if (score >= 70) return 'good';
  return 'warning';
}

export function CredibilityBadge({
  score,
  label,
  size = 'sm',
  showMax = true,
  className = '',
}: CredibilityBadgeProps) {
  const safeScore = Math.max(0, Math.min(100, Math.round(score)));
  const tone = getCredibilityTone(safeScore);

  return (
    <span
      className={`mosa-cred-badge mosa-cred-badge--${tone} mosa-cred-badge--${size} ${className}`.trim()}
      title={`Credibility Score: ${safeScore}/100`}
    >
      {tone === 'warning' ? <ShieldAlert size={size === 'md' ? 14 : 11} /> : <ShieldCheck size={size === 'md' ? 14 : 11} />}
      {label && <span className="mosa-cred-badge__label">{label}</span>}
      <strong className="tabular-nums">
        {safeScore}
        {showMax ? '/100' : ''}
      </strong>
    </span>
  );
}
