import { Badge } from '../components/Badge';
import type { CustEvent } from '../api/types';
import { CollectionPage } from './collections/CollectionPage';
import type { CollectionConfig } from './collections/CollectionPage';
import { IMAGE_FIELDS } from './collections/imageFields';

const DATE_STATUS_LABELS: Record<string, string> = {
  confirmed: 'Date confirmed',
  recurring: 'Happens every year',
  tba: 'Date not announced yet',
};

/** Show stored instants as Kigali wall-clock time (UTC+2, no daylight saving). */
function kigaliDraft(value: unknown): string {
  if (typeof value !== 'string' || !value) return '';
  if (!value.includes('T')) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Date(date.getTime() + 2 * 3600 * 1000).toISOString().slice(0, 16);
}

/** Send a typed time as Kigali time, so the server's own time zone never matters. */
function kigaliPayload(text: string): string | null {
  const value = text.trim();
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return `${value}:00+02:00`;
  return value;
}

const config: CollectionConfig<CustEvent> = {
  collection: 'events',
  itemLabel: 'Event',
  publishKey: 'isPublished',
  columns: [
    {
      key: 'title',
      header: 'Event',
      render: (row) => (
        <span className="cell-stack">
          <span>{row.title}</span>
          <span className="cell-sub">{row.location}</span>
        </span>
      ),
    },
    { key: 'category', header: 'Category', render: (row) => <Badge value={row.category} tone="neutral" /> },
    {
      key: 'dateLabel',
      header: 'When',
      render: (row) => (
        <span className="cell-stack">
          <span>{row.dateLabel}</span>
          {row.dateStatus !== 'confirmed' ? (
            <span className="cell-sub">{DATE_STATUS_LABELS[row.dateStatus] ?? row.dateStatus}</span>
          ) : null}
        </span>
      ),
    },
  ],
  fields: [
    { key: 'title', label: 'Title', type: 'text', section: 'About the event' },
    {
      key: 'category',
      label: 'Category',
      type: 'select',
      half: true,
      section: 'About the event',
      options: ['Festival', 'Coffee', 'Culture', 'Holiday', 'Business', 'Sport', 'Commemoration'],
    },
    { key: 'organizer', label: 'Organiser', type: 'text', nullable: true, half: true, section: 'About the event' },
    {
      key: 'summary',
      label: 'Short summary',
      type: 'textarea',
      section: 'About the event',
      hint: 'One or two sentences shown on the event card.',
    },
    { key: 'description', label: 'Full description', type: 'textarea', section: 'About the event' },
    {
      key: 'opportunities',
      label: 'Opportunities for local businesses',
      type: 'textarea',
      nullable: true,
      section: 'About the event',
    },

    {
      key: 'dateStatus',
      label: 'Date',
      type: 'select',
      half: true,
      section: 'When',
      options: ['confirmed', 'recurring', 'tba'],
      optionLabels: DATE_STATUS_LABELS,
    },
    {
      key: 'typicalMonth',
      label: 'Usual month',
      type: 'text',
      nullable: true,
      half: true,
      section: 'When',
      hint: 'For yearly events, e.g. July',
    },
    {
      key: 'startsAt',
      label: 'Starts',
      type: 'text',
      nullable: true,
      half: true,
      section: 'When',
      hint: '2027-07-04, or 2027-07-04T18:00 (Kigali time)',
      toDraft: kigaliDraft,
      toPayload: kigaliPayload,
    },
    {
      key: 'endsAt',
      label: 'Ends',
      type: 'text',
      nullable: true,
      half: true,
      section: 'When',
      hint: 'Optional, same format',
      toDraft: kigaliDraft,
      toPayload: kigaliPayload,
    },
    {
      key: 'dateLabel',
      label: 'Date as shown in the app',
      type: 'text',
      section: 'When',
      hint: 'Leave empty and it is written for you from the start and end dates.',
    },
    { key: 'recurrence', label: 'How often it happens', type: 'text', nullable: true, section: 'When', hint: 'For example “Every year in July”' },

    { key: 'location', label: 'Venue or place', type: 'text', half: true, section: 'Where' },
    { key: 'district', label: 'District', type: 'text', nullable: true, half: true, section: 'Where' },
    { key: 'latitude', label: 'Latitude', type: 'number', nullable: true, half: true, section: 'Where' },
    { key: 'longitude', label: 'Longitude', type: 'number', nullable: true, half: true, section: 'Where' },

    { key: 'officialUrl', label: 'Official website', type: 'text', nullable: true, half: true, section: 'Links' },
    { key: 'ticketUrl', label: 'Tickets link', type: 'text', nullable: true, half: true, section: 'Links' },
    {
      key: 'sources',
      label: 'Sources',
      type: 'stringlist',
      section: 'Links',
      hint: 'Links used to check the details, one per line.',
    },

    ...IMAGE_FIELDS,

    { key: 'isPublished', label: 'Show this event in the app', type: 'boolean', section: 'Visibility' },
  ],
};

export default function Events() {
  return <CollectionPage config={config} />;
}
