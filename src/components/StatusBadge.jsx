import React from 'react';

const STATUS_MAP = {
  Fresh: {
    pill: 'bg-fresh-bg text-on-fresh-bg border-fresh-border',
    dot: 'bg-on-fresh-bg',
  },
  'Expiring Soon': {
    pill: 'bg-expiring-bg text-on-expiring-bg border-expiring-border',
    dot: 'bg-on-expiring-bg',
  },
  Expired: {
    pill: 'bg-expired-bg text-on-expired-bg border-expired-border',
    dot: 'bg-on-expired-bg',
  },
};

export default function StatusBadge({ status, label }) {
  const style = STATUS_MAP[status] || STATUS_MAP.Fresh;
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full border shrink-0 whitespace-nowrap ${style.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`} aria-hidden="true" />
      <span className="font-label text-label-sm">{label || status}</span>
    </span>
  );
}
