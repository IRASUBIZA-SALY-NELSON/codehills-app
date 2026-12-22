import { titleCase } from '../utils/format';

export type BadgeTone = 'good' | 'wait' | 'info' | 'bad' | 'neutral';

const GOOD = new Set(['delivered', 'fulfilled', 'sent', 'paid', 'active', 'published', 'completed', 'true', 'admin']);
const WAIT = new Set(['placed', 'new', 'pending', 'unpaid', 'draft', 'preparing']);
const INFO = new Set(['confirmed', 'shipped']);
const BAD = new Set(['cancelled', 'canceled', 'failed', 'false', 'inactive']);

export function badgeTone(value: string): BadgeTone {
  const key = String(value).trim().toLowerCase();
  if (GOOD.has(key)) return 'good';
  if (WAIT.has(key)) return 'wait';
  if (INFO.has(key)) return 'info';
  if (BAD.has(key)) return 'bad';
  return 'neutral';
}

export function Badge({ value, tone }: { value: string; tone?: BadgeTone }) {
  return (
    <span className={`badge badge--${tone ?? badgeTone(value)}`}>
      <span className="badge-dot" aria-hidden="true" />
      {titleCase(String(value))}
    </span>
  );
}
