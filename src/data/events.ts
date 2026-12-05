/**
 * Rwanda events, December 2026 – December 2027. Source of truth:
 * `content/events.json` (researched; every event lists its sources, and its
 * date is marked confirmed, recurring or tba). The backend seeds the same
 * file from `umucocore-backend/backend/prisma/data/events.json`.
 *
 * To add an event, see docs/ADDING_EVENTS.md.
 */
import raw from './content/events.json';
import type { ImageKey } from './images';
import type { EventCategory, EventDateStatus, EventItem } from '../types';
import { formatEventDateLabel } from '../utils/eventDates';

interface RawEvent {
  id: string;
  title: string;
  category: string;
  startDate: string | null;
  endDate: string | null;
  dateStatus: string;
  typicalMonth: string | null;
  recurrence: string | null;
  venue: string | null;
  district: string | null;
  latitude: number | null;
  longitude: number | null;
  summary: string;
  description: string;
  organizer: string | null;
  officialUrl: string | null;
  ticketUrl: string | null;
  isFree: boolean | null;
  opportunities: string | null;
  sources: string[];
  image: { commonsPage: string; imageUrl: string; author: string; license: string; licenseUrl?: string } | null;
}

/** Bundled photo used while a remote image loads, or when an event has none. */
const FALLBACK_IMAGE: Record<EventCategory, ImageKey> = {
  Festival: 'festival',
  Coffee: 'coffeeHarvest',
  Culture: 'dance',
  Holiday: 'hills',
  Business: 'kigali',
  Sport: 'hills',
  Commemoration: 'hills',
};

export function toEventItem(e: RawEvent): EventItem {
  const category = e.category as EventCategory;
  const item: EventItem = {
    id: e.id,
    title: e.title,
    category,
    location: e.venue || 'To be announced',
    dateLabel: '',
    startsAt: e.startDate,
    endsAt: e.endDate,
    dateStatus: e.dateStatus as EventDateStatus,
    typicalMonth: e.typicalMonth,
    recurrence: e.recurrence,
    district: e.district,
    latitude: e.latitude,
    longitude: e.longitude,
    organizer: e.organizer,
    officialUrl: e.officialUrl,
    ticketUrl: e.ticketUrl,
    isFree: e.isFree,
    opportunities: e.opportunities,
    sources: e.sources,
    summary: e.summary,
    description: e.description,
    image: FALLBACK_IMAGE[category] ?? 'hills',
    imageUrl: e.image?.imageUrl,
    imageCredit: e.image
      ? { author: e.image.author, license: e.image.license, licenseUrl: e.image.licenseUrl, sourceUrl: e.image.commonsPage }
      : null,
    isDemo: false,
  };
  item.dateLabel = formatEventDateLabel(item);
  return item;
}

export const mockEvents: EventItem[] = (raw as RawEvent[]).map(toEventItem);

export const getEventById = (id: string): EventItem | undefined => mockEvents.find((e) => e.id === id);

/** Fallback image for events coming from the API without one. */
export const eventFallbackImage = (category: string): ImageKey => FALLBACK_IMAGE[category as EventCategory] ?? 'hills';
