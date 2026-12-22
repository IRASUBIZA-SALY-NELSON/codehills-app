import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { statsApi } from '../api/endpoints';
import type { OrderStatus, RecentOrder, RecentUser, Stats, TrendWeek } from '../api/types';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { AreaChart, BarList, ColumnChart } from '../components/charts';
import type { ChartPoint } from '../components/charts';
import { DataTable } from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { Icon } from '../components/Icon';
import type { IconName } from '../components/Icon';
import { ErrorState, Spinner } from '../components/Spinner';
import { useAsync } from '../hooks/useAsync';
import { formatDate, formatNumber, formatRwf } from '../utils/format';

type Stage = 'pending' | 'confirmed' | 'fulfilled' | 'cancelled';

/** Older orders used a longer lifecycle; fold those statuses into today's four stages. */
const STAGE_OF: Record<OrderStatus, Stage> = {
  pending: 'pending',
  placed: 'pending',
  confirmed: 'confirmed',
  preparing: 'confirmed',
  shipped: 'confirmed',
  fulfilled: 'fulfilled',
  delivered: 'fulfilled',
  cancelled: 'cancelled',
};

const STAGES: { key: Stage; label: string }[] = [
  { key: 'pending', label: 'Waiting for a reply' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'fulfilled', label: 'Fulfilled' },
  { key: 'cancelled', label: 'Cancelled' },
];

function countStages(byStatus: Stats['orders']['byStatus']): Record<Stage, number> {
  const counts: Record<Stage, number> = { pending: 0, confirmed: 0, fulfilled: 0, cancelled: 0 };
  for (const [status, count] of Object.entries(byStatus) as [OrderStatus, number][]) {
    const stage = STAGE_OF[status];
    if (stage) counts[stage] += count;
  }
  return counts;
}

const orderColumns: Column<RecentOrder>[] = [
  {
    key: 'customerName',
    header: 'Customer',
    render: (row) => (
      <span className="cell-stack">
        <span>{row.customerName}</span>
        <span className="cell-sub">
          {formatDate(row.createdAt)} · {formatNumber(row.itemCount)}{' '}
          {row.itemCount === 1 ? 'item' : 'items'}
        </span>
      </span>
    ),
  },
  { key: 'status', header: 'Status', render: (row) => <Badge value={row.status} /> },
  {
    key: 'totalRwf',
    header: 'Total',
    align: 'right',
    render: (row) => <span className="num">{formatRwf(row.totalRwf)}</span>,
  },
];

const userColumns: Column<RecentUser>[] = [
  {
    key: 'fullName',
    header: 'Name',
    render: (row) => (
      <span className="cell-stack">
        <span>{row.fullName}</span>
        <span className="cell-sub">{row.contact}</span>
      </span>
    ),
  },
  {
    key: 'authProvider',
    header: 'Signed up with',
    render: (row) => (row.authProvider === 'google' ? 'Google' : 'Email or phone'),
  },
  { key: 'createdAt', header: 'Joined', render: (row) => formatDate(row.createdAt) },
];

const CONTENT: { key: keyof Stats['content']; label: string; to: string; icon: IconName }[] = [
  { key: 'stories', label: 'Stories', to: '/stories', icon: 'stories' },
  { key: 'destinations', label: 'Places', to: '/destinations', icon: 'places' },
  { key: 'events', label: 'Events', to: '/events', icon: 'events' },
  { key: 'products', label: 'Products', to: '/products', icon: 'products' },
  { key: 'artisans', label: 'Artisans', to: '/artisans', icon: 'artisans' },
  { key: 'businesses', label: 'Businesses', to: '/businesses', icon: 'businesses' },
  { key: 'learning', label: 'Lessons', to: '/learning', icon: 'lessons' },
];

function weekLabel(week: string, long = false): string {
  const date = new Date(`${week}T12:00:00Z`);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(long ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  });
}

function TipLines({ title, lines }: { title: string; lines: string[] }) {
  return (
    <>
      <span className="chart-tip-title">{title}</span>
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    </>
  );
}

function Delta({ now, before, noun }: { now: number; before: number; noun: string }) {
  const diff = now - before;
  if (now === 0 && before === 0) return <span className="chart-note">None in the last four weeks</span>;
  const word = diff > 0 ? 'more' : 'fewer';
  return (
    <span className="chart-note">
      {formatNumber(now)} {noun} in the last four weeks
      {diff === 0 ? ', same as the four before' : `, ${formatNumber(Math.abs(diff))} ${word} than the four before`}
    </span>
  );
}

function sumLast(weeks: TrendWeek[], key: 'orders' | 'newUsers', from: number, to: number): number {
  return weeks.slice(weeks.length - to, weeks.length - from).reduce((n, w) => n + w[key], 0);
}

function Charts({ trends }: { trends: NonNullable<Stats['trends']> }) {
  const { weeks, topProducts } = trends;
  const thisWeek = weeks.length - 1;

  const orderPoints: ChartPoint[] = weeks.map((w, i) => ({
    label: `Week of ${weekLabel(w.week, true)}`,
    tick: i === thisWeek ? 'This wk' : weekLabel(w.week),
    value: w.orders,
    tip: (
      <TipLines
        title={i === thisWeek ? 'This week so far' : `Week of ${weekLabel(w.week)}`}
        lines={[
          `${formatNumber(w.orders)} ${w.orders === 1 ? 'order' : 'orders'}`,
          `Worth ${formatRwf(w.valueRwf)}, excluding cancelled`,
        ]}
      />
    ),
  }));

  const peoplePoints: ChartPoint[] = weeks.map((w, i) => ({
    label: `Week of ${weekLabel(w.week, true)}`,
    tick: i === thisWeek ? 'This wk' : weekLabel(w.week),
    value: w.totalUsers,
    tip: (
      <TipLines
        title={i === thisWeek ? 'This week so far' : `Week of ${weekLabel(w.week)}`}
        lines={[`${formatNumber(w.totalUsers)} people in total`, `${w.newUsers > 0 ? '+' : ''}${formatNumber(w.newUsers)} joined that week`]}
      />
    ),
  }));

  return (
    <div className="chart-grid">
      <Card title="Orders per week">
        <Delta now={sumLast(weeks, 'orders', 0, 4)} before={sumLast(weeks, 'orders', 4, 8)} noun="orders" />
        <ColumnChart points={orderPoints} caption="Orders per week, last 12 weeks" unit="Orders" />
      </Card>
      <Card title="People using the app">
        <Delta now={sumLast(weeks, 'newUsers', 0, 4)} before={sumLast(weeks, 'newUsers', 4, 8)} noun="joined" />
        <AreaChart points={peoplePoints} caption="People with an account, by week, last 12 weeks" unit="People" />
      </Card>
      <Card title="Most ordered products">
        <span className="chart-note">Items ordered, not counting cancelled orders</span>
        {topProducts.length === 0 ? (
          <p className="chart-empty">Once people order, the favourites show up here.</p>
        ) : (
          <BarList
            caption="Most ordered products"
            items={topProducts.map((p) => ({
              label: p.name,
              value: p.quantity,
              tip: `${formatNumber(p.quantity)} ${p.quantity === 1 ? 'item' : 'items'} ordered`,
            }))}
          />
        )}
      </Card>
    </div>
  );
}

export default function Overview() {
  const { data, loading, error, reload } = useAsync(() => statsApi.get(), []);

  if (loading) {
    return (
      <div className="page">
        <div className="page-loading">
          <Spinner label="Loading the overview…" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="page">
        <Card>
          <ErrorState message={error ?? 'The overview could not be loaded.'} onRetry={reload} />
        </Card>
      </div>
    );
  }

  const stages = countStages(data.orders.byStatus);
  const stageTotal = STAGES.reduce((sum, stage) => sum + stages[stage.key], 0);

  return (
    <div className="page">
      <section className="attention" aria-labelledby="attention-title">
        <div className="attention-head">
          <h2 id="attention-title" className="section-heading">
            Needs your attention
          </h2>
          <Button variant="ghost" size="sm" onClick={reload}>
            <Icon name="refresh" size={15} />
            Refresh
          </Button>
        </div>
        <div className="attention-grid">
          <AttentionCard
            count={stages.pending}
            tone="wait"
            title={stages.pending === 1 ? 'order is waiting for a reply' : 'orders are waiting for a reply'}
            hint="Call or message the customer, then mark the order confirmed or cancelled."
            done="No orders are waiting for a reply."
          />
          <AttentionCard
            count={stages.confirmed}
            tone="info"
            title={stages.confirmed === 1 ? 'confirmed order to fulfil' : 'confirmed orders to fulfil'}
            hint="Mark each one fulfilled once the customer has their items."
            done="Every confirmed order has been fulfilled."
          />
        </div>
      </section>

      <section className="metrics" aria-label="Key numbers">
        <Metric label="People using the app" value={formatNumber(data.users.total)}>
          {formatNumber(data.users.active)} active · {formatNumber(data.users.googleAccounts)} with
          Google
        </Metric>
        <Metric label="Joined this week" value={formatNumber(data.users.newThisWeek)} />
        <Metric label="Orders" value={formatNumber(data.orders.total)} />
        <Metric label="Value of orders" value={formatRwf(data.orders.revenueRwf)}>
          Not counting cancelled orders
        </Metric>
      </section>

      {data.trends ? <Charts trends={data.trends} /> : null}

      <Card title="Orders by stage">
        {stageTotal === 0 ? (
          <p className="muted-note">No orders yet.</p>
        ) : (
          <>
            <div className="stage-bar" role="img" aria-label={STAGES.map((s) => `${s.label}: ${stages[s.key]}`).join(', ')}>
              {STAGES.map((stage) =>
                stages[stage.key] > 0 ? (
                  <span
                    key={stage.key}
                    className={`stage-bar-part stage--${stage.key}`}
                    style={{ flexGrow: stages[stage.key] }}
                  />
                ) : null,
              )}
            </div>
            <ul className="stage-legend">
              {STAGES.map((stage) => (
                <li key={stage.key}>
                  <span className={`stage-swatch stage--${stage.key}`} aria-hidden="true" />
                  <span className="stage-legend-label">{stage.label}</span>
                  <span className="stage-legend-value">{formatNumber(stages[stage.key])}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <div className="split">
        <Card
          title="Latest orders"
          actions={
            <Link className="text-link" to="/orders">
              All orders <Icon name="chevronRight" size={14} />
            </Link>
          }
        >
          <DataTable
            columns={orderColumns}
            rows={data.recentOrders}
            rowKey={(row) => row.id}
            emptyMessage="No orders yet."
          />
        </Card>
        <Card
          title="Newest people"
          actions={
            <Link className="text-link" to="/users">
              All people <Icon name="chevronRight" size={14} />
            </Link>
          }
        >
          <DataTable
            columns={userColumns}
            rows={data.recentUsers}
            rowKey={(row) => row.id}
            emptyMessage="Nobody has signed up yet."
          />
        </Card>
      </div>

      <section aria-labelledby="content-title">
        <h2 id="content-title" className="section-heading">
          In the app
        </h2>
        <div className="content-grid">
          {CONTENT.map((item) => (
            <Link key={item.key} to={item.to} className="content-tile">
              <span className="content-tile-icon" aria-hidden="true">
                <Icon name={item.icon} size={18} />
              </span>
              <span className="content-tile-value">{formatNumber(data.content[item.key])}</span>
              <span className="content-tile-label">{item.label}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function AttentionCard({
  count,
  tone,
  title,
  hint,
  done,
}: {
  count: number;
  tone: 'wait' | 'info';
  title: string;
  hint: string;
  done: string;
}) {
  if (count === 0) {
    return (
      <div className="attention-card attention-card--clear">
        <span className="attention-check" aria-hidden="true">
          <Icon name="check" size={16} />
        </span>
        <p className="attention-done">{done}</p>
      </div>
    );
  }
  return (
    <Link to="/orders" className={`attention-card attention-card--${tone}`}>
      <span className="attention-count">{formatNumber(count)}</span>
      <span className="attention-text">
        <span className="attention-title">{title}</span>
        <span className="attention-hint">{hint}</span>
      </span>
      <Icon name="chevronRight" size={18} className="attention-arrow" />
    </Link>
  );
}

function Metric({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: ReactNode;
}) {
  return (
    <div className="metric">
      <span className="metric-label">{label}</span>
      <span className="metric-value">{value}</span>
      {children ? <span className="metric-sub">{children}</span> : null}
    </div>
  );
}
