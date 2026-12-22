import { useEffect, useState } from 'react';
import { ordersApi } from '../api/endpoints';
import type { EmailStatus, OrderRow, OrderStatus, Paginated, PaymentStatus } from '../api/types';
import { LEGACY_ORDER_STATUSES, ORDER_STATUSES, PAYMENT_STATUSES } from '../api/types';
import { badgeTone } from '../components/Badge';
import { Icon } from '../components/Icon';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { Pagination } from '../components/Pagination';
import { TextField } from '../components/TextField';
import { useAsync } from '../hooks/useAsync';
import { formatDate, formatNumber, formatRwf, formatTime, titleCase } from '../utils/format';

const PAGE_SIZE = 20;

function shortId(id: string): string {
  return id.length > 16 ? `${id.slice(0, 14)}…` : id;
}

/** Statuses offered for a row: the pre-order lifecycle, plus the row's own legacy status. */
function statusOptions(current: OrderStatus): OrderStatus[] {
  return LEGACY_ORDER_STATUSES.includes(current) ? [...ORDER_STATUSES, current] : ORDER_STATUSES;
}

function emailNeedsAttention(row: OrderRow): boolean {
  const bad = (s: EmailStatus | null) => s === 'failed' || s === 'skipped';
  return bad(row.email?.admin) || bad(row.email?.customer);
}

function emailTone(status: EmailStatus | null): 'good' | 'bad' | 'wait' | 'neutral' {
  if (status === 'sent') return 'good';
  if (status === 'failed' || status === 'skipped') return 'bad';
  if (status) return 'wait';
  return 'neutral';
}

function EmailPill({ who, status }: { who: string; status: EmailStatus | null }) {
  const text = status ? titleCase(status) : 'Not sent';
  return (
    <span className={`email-pill email-pill--${emailTone(status)}`} title={`${who} email: ${text}`}>
      <Icon name={status === 'sent' ? 'check' : status === 'failed' || status === 'skipped' ? 'alert' : 'mail'} size={12} />
      {who}
    </span>
  );
}

function EmailCell({ row }: { row: OrderRow }) {
  const { admin, customer } = row.email ?? { admin: null, customer: null };
  return (
    <span className="email-pills">
      <EmailPill who="Team" status={admin} />
      {row.customerEmail ? <EmailPill who="Customer" status={customer} /> : null}
    </span>
  );
}

export default function Orders() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [emailFailed, setEmailFailed] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const handle = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(handle);
  }, [search]);

  const { data, loading, error, reload } = useAsync<Paginated<OrderRow>>(
    () =>
      ordersApi.list({
        status,
        q: query,
        page,
        pageSize: PAGE_SIZE,
        ...(emailFailed && { emailFailed: 'true' as const }),
      }),
    [status, query, page, emailFailed],
  );

  const changeField = async (
    row: OrderRow,
    body: { status?: OrderStatus; paymentStatus?: PaymentStatus },
  ) => {
    setBusyId(row.id);
    setActionError(null);
    try {
      await ordersApi.update(row.id, body);
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update the order.');
    } finally {
      setBusyId(null);
    }
  };

  const resendEmail = async (row: OrderRow) => {
    setBusyId(row.id);
    setActionError(null);
    try {
      const updated = await ordersApi.resendEmail(row.id);
      if (emailNeedsAttention(updated)) {
        setActionError(`The email for order ${shortId(row.id)} still did not go out: ${updated.email.lastError ?? "no reason given"}`);
      }
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not resend the email.');
    } finally {
      setBusyId(null);
    }
  };

  const columns: Column<OrderRow>[] = [
    {
      key: 'id',
      header: 'Order',
      render: (row) => (
        <span className="mono" title={row.id}>
          {shortId(row.id)}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Placed',
      render: (row) => (
        <span className="cell-stack num">
          <span>{formatDate(row.createdAt)}</span>
          <span className="cell-sub">{formatTime(row.createdAt)}</span>
        </span>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      render: (row) => (
        <span className="cell-stack">
          <span>{row.customerName}</span>
          <span className="cell-sub">{row.customerEmail ?? row.customerContact ?? '—'}</span>
        </span>
      ),
    },
    { key: 'deliveryCity', header: 'District' },
    {
      key: 'itemCount',
      header: 'Items',
      align: 'right',
      render: (row) => formatNumber(row.itemCount),
    },
    {
      key: 'totalRwf',
      header: 'Total',
      align: 'right',
      render: (row) => <span className="num">{formatRwf(row.totalRwf)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <select
          className={`select select--inline select--${badgeTone(row.status)}`}
          value={row.status}
          disabled={busyId === row.id}
          aria-label="Order status"
          onChange={(event) => changeField(row, { status: event.target.value as OrderStatus })}
        >
          {statusOptions(row.status).map((option) => (
            <option key={option} value={option}>
              {titleCase(option)}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'email',
      header: 'Emails',
      render: (row) => <EmailCell row={row} />,
    },
    {
      key: 'paymentStatus',
      header: 'Payment',
      render: (row) => (
        <select
          className={`select select--inline select--${badgeTone(row.paymentStatus)}`}
          value={row.paymentStatus}
          disabled={busyId === row.id}
          aria-label="Payment status"
          onChange={(event) =>
            changeField(row, { paymentStatus: event.target.value as PaymentStatus })
          }
        >
          {PAYMENT_STATUSES.map((option) => (
            <option key={option} value={option}>
              {titleCase(option)}
            </option>
          ))}
        </select>
      ),
    },
  ];

  const renderExpanded = (row: OrderRow) => (
    <div className="order-detail">
      <div className="order-lines">
        <div className="order-lines-head">
          <span>Product</span>
          <span>Qty</span>
          <span>Unit price</span>
          <span>Subtotal</span>
        </div>
        {row.lines.length === 0 ? (
          <p className="order-lines-empty">No items were recorded for this order.</p>
        ) : (
          row.lines.map((line, index) => (
            <div className="order-lines-row" key={`${row.id}-${index}`}>
              <span>{line.productName}</span>
              <span>{formatNumber(line.quantity)}</span>
              <span>{formatRwf(line.priceRwf)}</span>
              <span>{formatRwf(line.priceRwf * line.quantity)}</span>
            </div>
          ))
        )}
        <div className="order-lines-total">
          <span>Total</span>
          <span>{formatRwf(row.totalRwf)}</span>
        </div>
      </div>

      <dl className="order-facts">
        <div>
          <dt>Deliver to</dt>
          <dd>
            {row.deliveryAddress ? `${row.deliveryAddress}, ` : ''}
            {row.deliveryCity}
          </dd>
        </div>
        <div>
          <dt>Payment method</dt>
          <dd>{row.paymentMethod ? titleCase(row.paymentMethod) : 'Not chosen yet'}</dd>
        </div>
        {row.note ? (
          <div>
            <dt>Customer note</dt>
            <dd>{row.note}</dd>
          </div>
        ) : null}
        <div>
          <dt>Order id</dt>
          <dd className="mono">{row.id}</dd>
        </div>
      </dl>

      {row.email?.lastError || emailNeedsAttention(row) ? (
        <div className="order-email-problem">
          {row.email?.lastError ? (
            <p className="alert alert--error">
              The last email failed after {row.email.attempts} attempt
              {row.email.attempts === 1 ? '' : 's'}: {row.email.lastError}
            </p>
          ) : null}
          {emailNeedsAttention(row) ? (
            <Button
              size="sm"
              variant="secondary"
              disabled={busyId === row.id}
              onClick={() => resendEmail(row)}
            >
              <Icon name="refresh" size={15} />
              {busyId === row.id ? 'Sending…' : 'Send the email again'}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="page">
      <Card>
        <div className="toolbar">
          <div className="toolbar-left">
            <TextField
              value={search}
              onChange={setSearch}
              type="search"
              placeholder="Search customer, email or order id"
            />
          </div>
          <div className="toolbar-right">
            {!loading && !error ? (
              <span className="toolbar-count">
                {data?.total ?? 0} {(data?.total ?? 0) === 1 ? 'order' : 'orders'}
              </span>
            ) : null}
          </div>
        </div>

        <div className="chip-row">
          <button
            type="button"
            className={`filter-chip${status === '' ? ' filter-chip--active' : ''}`}
            onClick={() => {
              setStatus('');
              setPage(1);
            }}
          >
            All
          </button>
          {ORDER_STATUSES.map((option) => (
            <button
              key={option}
              type="button"
              className={`filter-chip${status === option ? ' filter-chip--active' : ''}`}
              onClick={() => {
                setStatus(option);
                setPage(1);
              }}
            >
              {titleCase(option)}
            </button>
          ))}
          <button
            type="button"
            className={`filter-chip${emailFailed ? ' filter-chip--active' : ''}`}
            onClick={() => {
              setEmailFailed((v) => !v);
              setPage(1);
            }}
          >
            <Icon name="alert" size={14} />
            Email problems
          </button>
        </div>

        {actionError ? (
          <p className="alert alert--error" role="alert">
            {actionError}
          </p>
        ) : null}

        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          rowKey={(row) => row.id}
          renderExpanded={renderExpanded}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyMessage={query || status || emailFailed ? 'No orders match these filters.' : 'No orders yet. They show up here as soon as someone orders in the app.'}
        />

        {!loading && !error ? (
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={data?.total ?? 0}
            onPageChange={setPage}
          />
        ) : null}
      </Card>
    </div>
  );
}
