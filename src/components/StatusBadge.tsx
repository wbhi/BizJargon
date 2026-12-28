import { CheckCircle2, Info, MinusCircle } from 'lucide-react';
import type { DataStatus } from '../types/bizjargon';

interface StatusBadgeProps {
  status: DataStatus;
  label?: string;
  compact?: boolean;
}

const CONFIG: Record<
  DataStatus,
  {
    text: string;
    bg: string;
    border: string;
    color: string;
    Icon: typeof CheckCircle2;
  }
> = {
  verified: {
    text: 'Verified',
    bg: 'var(--brand-50)',
    border: 'var(--brand-200)',
    color: 'var(--brand-700)',
    Icon: CheckCircle2,
  },
  estimate: {
    text: 'Estimate',
    bg: 'var(--amber-50)',
    border: 'var(--amber-200)',
    color: 'var(--amber-700)',
    Icon: Info,
  },
  unavailable: {
    text: 'Unavailable',
    bg: 'var(--grey-100)',
    border: 'var(--grey-200)',
    color: 'var(--grey-600)',
    Icon: MinusCircle,
  },
};

export function StatusBadge({ status, label, compact = false }: StatusBadgeProps) {
  const { text, bg, border, color, Icon } = CONFIG[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap"
      style={{
        backgroundColor: bg,
        border: `1px solid ${border}`,
        color,
        fontSize: compact ? '0.75rem' : '0.8125rem',
        lineHeight: 1,
        padding: compact ? '0.28rem 0.55rem' : '0.32rem 0.65rem',
      }}
    >
      <Icon size={compact ? 12 : 13} strokeWidth={2} aria-hidden="true" />
      {label || text}
    </span>
  );
}
