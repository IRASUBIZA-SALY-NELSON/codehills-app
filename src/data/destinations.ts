/**
 * Places shown on the map. Source of truth: `content/places.json`
 * (researched; coordinates from Wikipedia/Wikidata/OpenStreetMap, photos
 * from Wikimedia Commons with their licences). The backend seeds the same
 * file from `umucocore-backend/backend/prisma/data/places.json`.
 */
import raw from './content/places.json';
import { destinationCategories } from './categories';
import type { ImageKey } from './images';
import type { Destination, DestinationCategory } from '../types';

interface RawPlace {
  id: string;
  name: string;
  nameRw: string | null;
  category: string;
  district: string | null;
  province: string | null;
  latitude: number;
  longitude: number;
  summary: string;
  description: string;
  howToGetThere: string | null;
  bestTime: string | null;
  officialUrl: string | null;
  factSources: string[];
  image: { commonsPage: string; imageUrl: string; author: string; license: string; licenseUrl?: string } | null;
}

/** Bundled photo used while the remote image loads, or when it can't. */
const FALLBACK_IMAGE: Record<DestinationCategory, ImageKey> = {
  Nature: 'volcanoes',
  Lakes: 'lakeKivu',
  Culture: 'exploreRoyalCourt',
  City: 'kigali',
};

export { destinationCategories };

export function toDestination(p: RawPlace): Destination {
  const category = p.category as DestinationCategory;
  return {
    id: p.id,
    name: p.name,
    nameRw: p.nameRw,
    category,
    summary: p.summary,
    description: p.description,
    latitude: p.latitude,
    longitude: p.longitude,
    district: p.district,
    province: p.province,
    howToGetThere: p.howToGetThere,
    bestTime: p.bestTime,
    officialUrl: p.officialUrl,
    sources: p.factSources,
    image: FALLBACK_IMAGE[category] ?? 'hills',
    imageUrl: p.image?.imageUrl,
    imageCredit: p.image
      ? { author: p.image.author, license: p.image.license, licenseUrl: p.image.licenseUrl, sourceUrl: p.image.commonsPage }
      : null,
    isDemo: false,
  };
}

export const mockDestinations: Destination[] = (raw as RawPlace[]).map(toDestination);

export const getDestinationById = (id: string): Destination | undefined =>
  mockDestinations.find((d) => d.id === id);
