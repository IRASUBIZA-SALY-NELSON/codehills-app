import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { collectionsApi } from '../../api/endpoints';
import type { Paginated } from '../../api/types';
import { useAsync } from '../../hooks/useAsync';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { CheckboxField, SelectField, TextField } from '../../components/TextField';
import { Icon } from '../../components/Icon';

export type FieldType = 'text' | 'number' | 'textarea' | 'stringlist' | 'boolean' | 'select';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  /** Friendly names for select options, keyed by stored value. */
  optionLabels?: Record<string, string>;
  nullable?: boolean;
  hint?: string;
  /** Heading of the form group this field belongs to. Fields keep config order. */
  section?: string;
  /** Take half the drawer width so two short fields sit side by side. */
  half?: boolean;
  /** Turn the stored value into the text shown in the form. */
  toDraft?: (value: unknown) => string;
  /** Turn the form text back into the value sent to the API. */
  toPayload?: (text: string) => unknown;
}

export interface CollectionConfig<T> {
  /** Path segment, e.g. "stories". */
  collection: string;
  /** Singular human label, e.g. "Story". */
  itemLabel: string;
  columns: Column<T>[];
  fields: FieldDef[];
  /** When set, rows expose a publish/active toggle that PATCHes this boolean field. */
  publishKey?: 'isPublished' | 'isActive';
  /** @deprecated The list now shows a Shown/Hidden switch. */
  publishLabels?: { on: string; off: string };
}

const FILTERS: { value: string; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'true', label: 'Shown' },
  { value: 'false', label: 'Hidden' },
];

function rowName(row: unknown): string {
  const source = row as Record<string, unknown>;
  const name = source.title ?? source.name ?? source.fullName;
  return typeof name === 'string' && name.trim() ? name : '';
}

function groupFields(fields: FieldDef[]): { section: string; fields: FieldDef[] }[] {
  const groups: { section: string; fields: FieldDef[] }[] = [];
  for (const field of fields) {
    const section = field.section ?? '';
    const last = groups[groups.length - 1];
    if (last && last.section === section) last.fields.push(field);
    else groups.push({ section, fields: [field] });
  }
  return groups;
}

const PAGE_SIZE = 20;

function defaultFor(field: FieldDef): unknown {
  switch (field.type) {
    case 'number':
      return '';
    case 'boolean':
      return false;
    case 'select':
      return field.options && field.options.length > 0 ? field.options[0] : '';
    default:
      return '';
  }
}

function emptyDraft(fields: FieldDef[]): Record<string, unknown> {
  const draft: Record<string, unknown> = {};
  for (const field of fields) draft[field.key] = defaultFor(field);
  return draft;
}

function rowToDraft<T>(fields: FieldDef[], row: T): Record<string, unknown> {
  const source = row as Record<string, unknown>;
  const draft: Record<string, unknown> = {};
  for (const field of fields) {
    const value = source[field.key];
    if (field.toDraft) {
      draft[field.key] = field.toDraft(value);
    } else if (field.type === 'stringlist') {
      draft[field.key] = Array.isArray(value) ? value.join('\n') : '';
    } else if (field.type === 'boolean') {
      draft[field.key] = Boolean(value);
    } else if (field.type === 'number') {
      draft[field.key] = typeof value === 'number' ? value : value == null ? '' : String(value);
    } else {
      draft[field.key] = value == null ? '' : String(value);
    }
  }
  return draft;
}

function buildPayload(fields: FieldDef[], draft: Record<string, unknown>): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const field of fields) {
    const raw = draft[field.key];
    if (field.toPayload) {
      payload[field.key] = field.toPayload(String(raw ?? ''));
      continue;
    }
    switch (field.type) {
      case 'number': {
        if (raw === '' || raw === null || raw === undefined) {
          payload[field.key] = field.nullable ? null : 0;
        } else {
          const parsed = Number(raw);
          payload[field.key] = Number.isNaN(parsed) ? (field.nullable ? null : 0) : parsed;
        }
        break;
      }
      case 'boolean': {
        payload[field.key] = Boolean(raw);
        break;
      }
      case 'stringlist': {
        payload[field.key] = String(raw ?? '')
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.length > 0);
        break;
      }
      default: {
        const text = String(raw ?? '');
        payload[field.key] = field.nullable && text.trim() === '' ? null : text;
      }
    }
  }
  return payload;
}

export function CollectionPage<T extends { id: string }>({
  config,
}: {
  config: CollectionConfig<T>;
}) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [published, setPublished] = useState('');

  useEffect(() => {
    const handle = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(handle);
  }, [search]);

  const supportsPublished = Boolean(config.publishKey);

  const { data, loading, error, reload } = useAsync<Paginated<T>>(
    () =>
      collectionsApi.list<T>(config.collection, {
        q: query,
        page,
        pageSize: PAGE_SIZE,
        published: supportsPublished && published !== '' ? published : undefined,
      }),
    [config.collection, query, page, published, supportsPublished],
  );

  const [draft, setDraft] = useState<Record<string, unknown> | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<T | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);

  const isCreating = draft !== null && editingId === null;
  const isEditing = draft !== null && editingId !== null;
  const drawerOpen = draft !== null;

  const closeDrawer = useCallback(() => {
    setDraft(null);
    setEditingId(null);
    setFormError(null);
  }, []);

  const openCreate = () => {
    setDraft(emptyDraft(config.fields));
    setEditingId(null);
    setFormError(null);
  };

  const openEdit = (row: T) => {
    setDraft(rowToDraft(config.fields, row));
    setEditingId(row.id);
    setFormError(null);
  };

  const setField = (key: string, value: unknown) => {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setFormError(null);
    try {
      const payload = buildPayload(config.fields, draft);
      if (editingId) {
        await collectionsApi.update(config.collection, editingId, payload);
      } else {
        await collectionsApi.create(config.collection, payload);
      }
      closeDrawer();
      reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletingBusy(true);
    setRowError(null);
    try {
      await collectionsApi.remove(config.collection, deleting.id);
      setDeleting(null);
      reload();
    } catch (err) {
      setRowError(err instanceof Error ? err.message : 'Could not delete the item.');
    } finally {
      setDeletingBusy(false);
    }
  };

  const togglePublish = async (row: T) => {
    if (!config.publishKey) return;
    const source = row as Record<string, unknown>;
    setBusyId(row.id);
    setRowError(null);
    try {
      await collectionsApi.update(config.collection, row.id, {
        [config.publishKey]: !source[config.publishKey],
      });
      reload();
    } catch (err) {
      setRowError(err instanceof Error ? err.message : 'Could not update the item.');
    } finally {
      setBusyId(null);
    }
  };

  const rows = data?.items ?? [];
  const total = data?.total ?? 0;

  const switchColumn: Column<T> | null = config.publishKey
    ? {
        key: '__shown',
        header: 'Shown in app',
        render: (row) => {
          const source = row as Record<string, unknown>;
          const on = Boolean(source[config.publishKey ?? '']);
          const name = rowName(row) || config.itemLabel;
          return (
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label={`Show ${name} in the app`}
              className={`switch${on ? ' switch--on' : ''}`}
              disabled={busyId === row.id}
              onClick={() => togglePublish(row)}
            >
              <span className="switch-track" aria-hidden="true">
                <span className="switch-thumb" />
              </span>
              <span className="switch-label">{on ? 'Shown' : 'Hidden'}</span>
            </button>
          );
        },
      }
    : null;

  const columns: Column<T>[] = [
    ...config.columns.filter((column) => column.key !== config.publishKey),
    ...(switchColumn ? [switchColumn] : []),
  ];

  const renderRowActions = (row: T): ReactNode => {
    const name = rowName(row) || config.itemLabel.toLowerCase();
    return (
      <div className="row-actions">
        <Button variant="secondary" size="sm" onClick={() => openEdit(row)}>
          <Icon name="edit" size={15} />
          Edit
        </Button>
        <button
          type="button"
          className="icon-btn icon-btn--danger"
          aria-label={`Delete ${name}`}
          title="Delete"
          onClick={() => setDeleting(row)}
        >
          <Icon name="trash" size={16} />
        </button>
      </div>
    );
  };

  return (
    <div className="page">
      <Card>
        <div className="toolbar">
          <div className="toolbar-left">
            <TextField
              value={search}
              onChange={setSearch}
              type="search"
              placeholder="Search"
              ariaLabel={`Search ${config.collection}`}
            />
            {supportsPublished ? (
              <div className="segmented" role="group" aria-label="Filter by visibility">
                {FILTERS.map((filter) => (
                  <button
                    key={filter.value || 'all'}
                    type="button"
                    className={`segmented-item${published === filter.value ? ' segmented-item--active' : ''}`}
                    aria-pressed={published === filter.value}
                    onClick={() => {
                      setPublished(filter.value);
                      setPage(1);
                    }}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <div className="toolbar-right">
            {!loading && !error ? (
              <span className="toolbar-count">
                {total} {total === 1 ? 'item' : 'items'}
              </span>
            ) : null}
            <Button onClick={openCreate}>
              <Icon name="plus" size={16} />
              New {config.itemLabel.toLowerCase()}
            </Button>
          </div>
        </div>

        {rowError ? <p className="alert alert--error">{rowError}</p> : null}

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          renderActions={renderRowActions}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyMessage={
            query || published
              ? 'Nothing matches. Try a different search or filter.'
              : `No ${config.collection} yet. Add the first one with “New ${config.itemLabel.toLowerCase()}”.`
          }
        />

        {!loading && !error ? (
          <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
        ) : null}
      </Card>

      <Modal
        open={drawerOpen}
        variant="drawer"
        title={
          isCreating
            ? `New ${config.itemLabel}`
            : isEditing
              ? `Edit ${config.itemLabel}`
              : config.itemLabel
        }
        onClose={closeDrawer}
        footer={
          <div className="modal-footer-actions">
            <Button variant="secondary" onClick={closeDrawer} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? 'Saving…' : isCreating ? `Add ${config.itemLabel.toLowerCase()}` : 'Save changes'}
            </Button>
          </div>
        }
      >
        {formError ? <p className="alert alert--error">{formError}</p> : null}
        {draft
          ? groupFields(config.fields).map((group, groupIndex) => (
              <fieldset className="form-section" key={`${group.section}-${groupIndex}`}>
                {group.section ? <legend className="form-section-title">{group.section}</legend> : null}
                <div className="form-grid">
                  {group.fields.map((field) => (
                    <div
                      key={field.key}
                      className={field.half ? 'form-cell form-cell--half' : 'form-cell'}
                    >
                      {renderField(field, draft[field.key], (next) => setField(field.key, next))}
                    </div>
                  ))}
                </div>
              </fieldset>
            ))
          : null}
      </Modal>

      <Modal
        open={deleting !== null}
        title={`Delete ${config.itemLabel}`}
        onClose={() => setDeleting(null)}
        footer={
          <div className="modal-footer-actions">
            <Button variant="secondary" onClick={() => setDeleting(null)} disabled={deletingBusy}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete} disabled={deletingBusy}>
              {deletingBusy ? 'Deleting…' : 'Delete'}
            </Button>
          </div>
        }
      >
        <p className="confirm-text">
          {deleting && rowName(deleting) ? (
            <>
              <strong>{rowName(deleting)}</strong> will be removed from the app straight away.
            </>
          ) : (
            <>This {config.itemLabel.toLowerCase()} will be removed from the app straight away.</>
          )}{' '}
          This can’t be undone. To take it out of the app for now, switch off “Shown in app”
          instead.
        </p>
      </Modal>
    </div>
  );
}

function renderField(field: FieldDef, value: unknown, onChange: (next: unknown) => void): ReactNode {
  if (field.type === 'boolean') {
    return (
      <CheckboxField label={field.label} checked={Boolean(value)} onChange={(checked) => onChange(checked)} />
    );
  }
  if (field.type === 'select') {
    return (
      <SelectField
        label={field.label}
        hint={field.hint}
        options={field.options ?? []}
        labels={field.optionLabels}
        value={String(value ?? '')}
        onChange={(next) => onChange(next)}
      />
    );
  }
  if (field.type === 'textarea' || field.type === 'stringlist') {
    return (
      <TextField
        label={field.label}
        hint={field.hint ?? (field.type === 'stringlist' ? 'One per line.' : undefined)}
        multiline
        rows={field.type === 'stringlist' ? 4 : 4}
        value={String(value ?? '')}
        onChange={(next) => onChange(next)}
      />
    );
  }
  return (
    <TextField
      label={field.label}
      hint={field.hint}
      type={field.type === 'number' ? 'number' : 'text'}
      value={String(value ?? '')}
      onChange={(next) => onChange(next)}
    />
  );
}
