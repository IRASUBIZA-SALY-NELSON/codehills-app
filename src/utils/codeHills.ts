/**
 * Rules for the "Join Code Hills 1002" offer (Nazli Tech School Rwanda, Cohort 2).
 * Pure functions only, so they can be unit-tested without React Native.
 */

/** The app's main features. Using one of them counts toward unlocking the offer. */
export type ExploreFeature = 'stories' | 'places' | 'shop' | 'business';

export const EXPLORE_FEATURES: { key: ExploreFeature; label: string; hint: string }[] = [
  { key: 'stories', label: 'Read a story', hint: 'Open any story in Stories' },
  { key: 'places', label: 'Visit a place', hint: 'Open a place on the Map' },
  { key: 'shop', label: 'Look at a product', hint: 'Open a product in the Shop' },
  { key: 'business', label: 'Try the business tools', hint: 'Open My Business from Profile' },
];

/** How many different main features unlock the offer. */
export const FEATURES_TO_UNLOCK = 3;

/** Text in the config until NTS issues the team's real coupon code. */
export const COUPON_PLACEHOLDER = 'REPLACE_WITH_NTS_CODE';

export interface JoinProgress {
  explored: ExploreFeature[];
  /** True once the one-time "you unlocked it" pop-up has been shown. */
  promptShown: boolean;
}

export const defaultJoinProgress: JoinProgress = { explored: [], promptShown: false };

/** Adds a feature once. Returns the same object when nothing changes. */
export function markFeature(progress: JoinProgress, feature: ExploreFeature): JoinProgress {
  if (progress.explored.includes(feature)) return progress;
  return { ...progress, explored: [...progress.explored, feature] };
}

export function exploredCount(progress: JoinProgress): number {
  return EXPLORE_FEATURES.filter((f) => progress.explored.includes(f.key)).length;
}

export function isUnlocked(progress: JoinProgress): boolean {
  return exploredCount(progress) >= FEATURES_TO_UNLOCK;
}

/** True when the coupon is a real code rather than the placeholder or empty. */
export function hasRealCoupon(code: string): boolean {
  const c = code.trim();
  return c.length > 0 && c !== COUPON_PLACEHOLDER;
}

export interface Plan {
  key: 'student' | 'institution';
  name: string;
  detail: string;
  priceRwf: number;
  discountPercent: number;
}

export const PLANS: Plan[] = [
  { key: 'student', name: 'Student', detail: '10 weeks · pay in two installments', priceRwf: 60_000, discountPercent: 15 },
  { key: 'institution', name: 'Institution', detail: 'Up to 50 students', priceRwf: 2_500_000, discountPercent: 10 },
];

export function discountedPrice(plan: Pick<Plan, 'priceRwf' | 'discountPercent'>): number {
  return Math.round((plan.priceRwf * (100 - plan.discountPercent)) / 100);
}
