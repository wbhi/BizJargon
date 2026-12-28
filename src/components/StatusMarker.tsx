import type { DataStatus } from '../types/bizjargon';

export const STATUS_META: Record<
  DataStatus,
  { label: string; color: string; square: string; bar: string }
> = {
  verified: {
    label: 'Verified',
    color: '#164B35',
    square: '#164B35',
    bar: '#164B35',
  },
  estimate: {
    label: 'Estimate',
    color: '#7c4509',
    square: '#99580e',
    bar: '#99580e',
  },
  unavailable: {
    label: 'Unavailable',
    color: '#4f4f4a',
    square: '#8c8b84',
    bar: '#8c8b84',
  },
};

export function StatusMarker({ status, label }: { status: DataStatus; label?: string }) {
  const meta = STATUS_META[status];
  return (
    <span
      className="inline-flex items-center gap-2 whitespace-nowrap mono-num text-[0.75rem] font-semibold uppercase tracking-[0.08em]"
      style={{ color: meta.color }}
    >
      <span
        aria-hidden="true"
        className="inline-block w-1.5 h-1.5 shrink-0"
        style={{ backgroundColor: meta.square }}
      />
      <span>{label ?? meta.label}</span>
    </span>
  );
}
