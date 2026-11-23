import { images, type ImageKey } from './images';

/**
 * Logical image keys from src/data/data.js mapped onto bundled assets.
 * Keys without a dedicated photograph fall back to the closest available image.
 */
export const STORY_IMAGE_ALIASES: Record<string, ImageKey> = {
  'royal-court': 'exploreRoyalCourt',
  buhanga: 'exploreBuhanga',
  ruganzu: 'exploreRuganzu',
  'lake-kivu': 'exploreLakeKivu',
  inanga: 'exploreInanga',
  nyanza: 'exploreNyanza',
  intore: 'exploreIntore',
  artifact: 'exploreArtifact',
  weaving: 'exploreWeaving',
  safari: 'exploreSafari',
  imigongo: 'exploreImigongo',
};

/** All logical explore keys now have dedicated local assets. */
export const MISSING_STORY_IMAGE_ASSETS = [] as const;

export function resolveImageKey(key: string | undefined | null): ImageKey {
  if (key && key in images) return key as ImageKey;
  if (key && STORY_IMAGE_ALIASES[key]) return STORY_IMAGE_ALIASES[key];
  return 'hills';
}

export function isKnownImageKey(key: string): key is ImageKey {
  return key in images;
}
