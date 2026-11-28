import type { Supplier } from '../types';

export function toTimestampMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (
    typeof val === 'object' &&
    val !== null &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function formatShortTime(val: unknown): string {
  const ms = toTimestampMillis(val);
  if (!ms) return '';
  const date = new Date(ms);
  const now = new Date();
  const diffMs = now.getTime() - ms;

  if (diffMs < 60_000) return 'Just now';
  if (diffMs < 3_600_000) return `${Math.floor(diffMs / 60_000)}m`;

  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();
  if (isYesterday) return 'Yesterday';

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatBubbleTime(val: unknown): string {
  const ms = toTimestampMillis(val);
  if (!ms) return '';
  return new Date(ms).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getSupplierResponseStats(supplier: Supplier): {
  responseRate: number;
  replySpeedLabel: string;
} {
  if (typeof supplier.responseRate === 'number' && supplier.replySpeedLabel) {
    return {
      responseRate: supplier.responseRate,
      replySpeedLabel: supplier.replySpeedLabel,
    };
  }
  let hash = 0;
  for (let i = 0; i < supplier.id.length; i++) {
    hash = (hash * 31 + supplier.id.charCodeAt(i)) % 97;
  }
  const responseRate = supplier.rating >= 4.8 ? 96 + (hash % 4) : 91 + (hash % 6);
  const replySpeedLabel =
    hash % 3 === 0 ? 'Usually replies in ~30m' : hash % 3 === 1 ? 'Usually replies within 1 hr' : 'Usually replies within 2 hrs';
  return { responseRate, replySpeedLabel };
}
