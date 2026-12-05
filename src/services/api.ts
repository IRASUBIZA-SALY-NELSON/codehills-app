/**
 * Content service — stories, products, destinations, events, learning resources.
 *
 * Switches between the local mock data and the UmucoCore backend
 * based on config.useMockData (driven by EXPO_PUBLIC_API_URL).
 *
 * The HTTP implementation maps backend responses onto the exact TypeScript
 * types the app already uses so no screen needs to change.
 */
import { config } from './config';
import { api } from './apiClient';
import { mockStories, getStoryById } from '../data/stories';
import { mockProducts }         from '../data/products';
import { mockDestinations }     from '../data/destinations';
import { mockEvents, eventFallbackImage } from '../data/events';
import { formatEventDateLabel } from '../utils/eventDates';
import { mockLearningResources } from '../data/business';
import type { ContentService }  from './interfaces';
import type { Story, Product, Destination, EventItem, LearningResource } from '../types';
import type { ImageKey } from '../data/images';

// ─── Response types from the backend ─────────────────────────────────────────

interface ListResponse<T> { items: T[]; total: number }

interface ApiStory {
  id: string; title: string; subtitle?: string; category: string;
  explorerCategory?: string; era?: string; location?: string;
  latitude?: number; longitude?: number; summary: string;
  contentSummary?: string; body: string[]; tags: string[]; gallery: string[];
  imageKey?: string; imageUrl?: string; relatedStoryIds: string[];
  xpReward: number; sourceNote?: string; sources?: { title: string; url: string }[];
  imageCredit?: Story['imageCredit']; isDemo: boolean;
}

interface ApiProduct {
  id: string; name: string; slug: string; shortDescription: string;
  description: string; category: string; categoryId: string; priceRwf: number;
  currency: string; craftsmanship: string; tags: string[]; imageKey?: string;
  imageUrl?: string; gallery: string[];
  artisan: { name: string; location: string };
  sellerName: string; rating?: number; reviewCount: number;
  rewardStoryId?: string; isActive: boolean; isDemo: boolean;
}

interface ApiDestination {
  id: string; name: string; nameRw?: string | null; category: string; summary: string; description: string;
  latitude: number; longitude: number; district?: string | null; province?: string | null;
  howToGetThere?: string | null; bestTime?: string | null; officialUrl?: string | null; sources?: string[];
  imageKey?: string; imageUrl?: string; imageCredit?: Destination['imageCredit']; isDemo: boolean;
}

interface ApiEvent {
  id: string; title: string; category: string; location: string; dateLabel: string;
  startsAt?: string | null; endsAt?: string | null; dateStatus?: EventItem['dateStatus'];
  typicalMonth?: string | null; recurrence?: string | null; district?: string | null;
  latitude?: number | null; longitude?: number | null; organizer?: string | null;
  officialUrl?: string | null; ticketUrl?: string | null; isFree?: boolean | null;
  opportunities?: string | null; sources?: string[]; summary: string; description: string;
  imageKey?: string; imageUrl?: string; imageCredit?: EventItem['imageCredit']; isDemo: boolean;
}

interface ApiLearning {
  id: string; title: string; summary: string; body: string[]; isDemo: boolean;
}

// ─── Mappers ─────────────────────────────────────────────────────────────────

function mapStory(s: ApiStory): Story {
  return {
    id: s.id,
    title: s.title,
    subtitle: s.subtitle ?? '',
    category: s.category,
    summary: s.summary,
    body: Array.isArray(s.body) ? s.body : [],
    tags: s.tags,
    image: (s.imageKey ?? 'hills') as ImageKey,
    imageUrl: s.imageUrl,
    gallery: (s.gallery ?? []) as ImageKey[],
    relatedStoryIds: s.relatedStoryIds ?? [],
    location: s.location,
    explorerCategory: s.explorerCategory,
    isDemo: s.isDemo,
    sourceNote: s.sourceNote,
    sources: s.sources ?? [],
    imageCredit: s.imageCredit ?? null,
  };
}

function mapProduct(p: ApiProduct): Product {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    shortDescription: p.shortDescription,
    description: p.description,
    category: p.category as Product['category'],
    categoryId: p.categoryId,
    priceRwf: p.priceRwf,
    currency: 'RWF',
    image: (p.imageKey ?? 'basket') as ImageKey,
    imageUrl: p.imageUrl,
    gallery: (p.gallery ?? []) as ImageKey[],
    craftsmanship: p.craftsmanship,
    tags: p.tags,
    artisan: p.artisan,
    sellerName: p.sellerName,
    isActive: p.isActive,
    rewardStoryId: p.rewardStoryId ?? '',
    isDemo: p.isDemo,
  };
}

function mapDestination(d: ApiDestination): Destination {
  return {
    id: d.id,
    name: d.name,
    nameRw: d.nameRw ?? null,
    category: d.category as Destination['category'],
    summary: d.summary,
    description: d.description,
    latitude: d.latitude,
    longitude: d.longitude,
    district: d.district ?? null,
    province: d.province ?? null,
    howToGetThere: d.howToGetThere ?? null,
    bestTime: d.bestTime ?? null,
    officialUrl: d.officialUrl ?? null,
    sources: d.sources ?? [],
    image: (d.imageKey ?? 'hills') as ImageKey,
    imageUrl: d.imageUrl ?? undefined,
    imageCredit: d.imageCredit ?? null,
    isDemo: d.isDemo,
  };
}

function mapEvent(e: ApiEvent): EventItem {
  return {
    id: e.id,
    title: e.title,
    category: e.category as EventItem['category'],
    location: e.location,
    // Format on the device so labels match the rest of the app.
    dateLabel: e.startsAt || e.recurrence || e.typicalMonth ? formatEventDateLabel(e) : e.dateLabel,
    startsAt: e.startsAt ?? null,
    endsAt: e.endsAt ?? null,
    dateStatus: e.dateStatus ?? 'confirmed',
    typicalMonth: e.typicalMonth ?? null,
    recurrence: e.recurrence ?? null,
    district: e.district ?? null,
    latitude: e.latitude ?? null,
    longitude: e.longitude ?? null,
    organizer: e.organizer ?? null,
    officialUrl: e.officialUrl ?? null,
    ticketUrl: e.ticketUrl ?? null,
    isFree: e.isFree ?? null,
    opportunities: e.opportunities ?? null,
    sources: e.sources ?? [],
    summary: e.summary,
    description: e.description,
    image: (e.imageKey as ImageKey | undefined) ?? eventFallbackImage(e.category),
    imageUrl: e.imageUrl ?? undefined,
    imageCredit: e.imageCredit ?? null,
    isDemo: e.isDemo,
  };
}

function mapLearning(r: ApiLearning): LearningResource {
  return {
    id: r.id,
    title: r.title,
    summary: r.summary,
    body: Array.isArray(r.body) ? r.body : [],
    isDemo: r.isDemo,
  };
}

// ─── Mock implementation ──────────────────────────────────────────────────────

const mockContentService: ContentService = {
  getStories:         async () => mockStories,
  getProducts:        async () => mockProducts,
  getDestinations:    async () => mockDestinations,
  getEvents:          async () => mockEvents,
  getLearningResources: async () => mockLearningResources,
};

// ─── HTTP implementation ──────────────────────────────────────────────────────

const httpContentService: ContentService = {
  async getStories() {
    // Hardcoded heritage stories always load first; backend CRUD stories
    // append after (deduped by id). If the backend is unreachable, the
    // hardcoded stories still show so the tab is never empty.
    try {
      const res = await api.get<ListResponse<ApiStory>>('/stories?limit=100');
      const backend = res.items.map(mapStory);
      const hardcodedIds = new Set(mockStories.map((s) => s.id));
      const newBackend = backend.filter((s) => !hardcodedIds.has(s.id));
      return [...mockStories, ...newBackend];
    } catch {
      return mockStories;
    }
  },

  async getProducts() {
    const res = await api.get<ListResponse<ApiProduct>>('/products?limit=100');
    return res.items.map(mapProduct);
  },

  async getDestinations() {
    const res = await api.get<ListResponse<ApiDestination>>('/destinations?limit=100');
    return res.items.map(mapDestination);
  },

  async getEvents() {
    const res = await api.get<ListResponse<ApiEvent>>('/events?limit=100');
    return res.items.map(mapEvent);
  },

  async getLearningResources() {
    const res = await api.get<ListResponse<ApiLearning>>('/learning');
    return res.items.map(mapLearning);
  },
};

export const contentService: ContentService = config.useMockData
  ? mockContentService
  : httpContentService;

// ─── Individual item fetchers (used by detail screens) ───────────────────────

export async function fetchStory(id: string): Promise<Story | null> {
  // Always check hardcoded stories first so they're available offline and
  // before any backend call completes.
  const local = getStoryById(id);
  if (config.useMockData) return local ?? null;
  if (local) return local;
  try {
    return mapStory(await api.get<ApiStory>(`/stories/${id}`));
  } catch { return null; }
}

export async function fetchProduct(id: string): Promise<Product | null> {
  if (config.useMockData) {
    const { getProductById } = await import('../data/products');
    return getProductById(id) ?? null;
  }
  try {
    return mapProduct(await api.get<ApiProduct>(`/products/${id}`));
  } catch { return null; }
}

export async function fetchDestination(id: string): Promise<Destination | null> {
  if (config.useMockData) {
    const { getDestinationById } = await import('../data/destinations');
    return getDestinationById(id) ?? null;
  }
  try {
    return mapDestination(await api.get<ApiDestination>(`/destinations/${id}`));
  } catch { return null; }
}

export async function fetchEvent(id: string): Promise<EventItem | null> {
  if (config.useMockData) {
    const { getEventById } = await import('../data/events');
    return getEventById(id) ?? null;
  }
  try {
    return mapEvent(await api.get<ApiEvent>(`/events/${id}`));
  } catch { return null; }
}

export async function fetchLearningResource(id: string): Promise<LearningResource | null> {
  if (config.useMockData) {
    const { mockLearningResources } = await import('../data/business');
    return mockLearningResources.find((r) => r.id === id) ?? null;
  }
  try {
    return mapLearning(await api.get<ApiLearning>(`/learning/${id}`));
  } catch { return null; }
}
