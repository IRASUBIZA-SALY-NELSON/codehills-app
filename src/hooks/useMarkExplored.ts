import { useEffect } from 'react';
import { useApp } from './AppContext';
import type { ExploreFeature } from '../utils/codeHills';

/**
 * Records that the person used one of the main features, once the screen has
 * real content to show (`ready`). Counts toward the Code Hills 1002 offer.
 */
export function useMarkExplored(feature: ExploreFeature, ready = true): void {
  const { markExplored } = useApp();
  useEffect(() => {
    if (ready) markExplored(feature);
  }, [feature, ready, markExplored]);
}
