import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { loadAppData, saveAppData, defaultAppData, clearAppData } from '../services/storage';
import { authService, httpAuth } from '../services/auth';
import { orderService, fetchOrders } from '../services/orders';
import { config } from '../services/config';
import { tokenStorage } from '../services/tokenStorage';
import { setAuthExpiredHandler } from '../services/apiClient';
import { navigationRef } from '../navigation/navigationRef';
import {
  syncFavorite,
  syncBookmark,
  fetchFavoriteIds,
  fetchBookmarkIds,
  fetchUnlockedStoryIds,
} from '../services/collections';
import {
  fetchBusiness,
  saveBusiness as apiSaveBusiness,
  addBusinessProduct as apiAddBusinessProduct,
  removeBusinessProduct as apiRemoveBusinessProduct,
} from '../services/business';
import type {
  AppData,
  BusinessProduct,
  BusinessProfile,
  DeliveryDetails,
  LanguageCode,
  Order,
  Product,
  UserProfile,
} from '../types';
import { makeId } from '../utils/format';
import { markFeature, type ExploreFeature } from '../utils/codeHills';

interface AppContextValue {
  ready: boolean;
  data: AppData;
  cartCount: number;
  cartSubtotal: number;
  signIn: (contact: string, password: string, remember: boolean) => Promise<UserProfile>;
  signUp: (fullName: string, contact: string, password: string) => Promise<UserProfile>;
  /** Called after a successful Google OAuth flow with the resolved profile. */
  signInWithGoogle: (user: UserProfile) => Promise<void>;
  signOut: () => Promise<void>;
  /** Deletes the account on the server (or device) and wipes all local data. */
  deleteAccount: () => Promise<void>;
  toggleFavorite: (productId: string) => void;
  toggleBookmark: (storyId: string) => void;
  toggleSavedPlace: (destinationId: string) => void;
  addToCart: (product: Product, quantity?: number) => void;
  setCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  /** Sends a pre-order request. Reuse `idempotencyKey` when retrying the same checkout. */
  placeOrder: (delivery: DeliveryDetails, idempotencyKey: string) => Promise<Order>;
  setLanguage: (code: LanguageCode) => void;
  saveBusiness: (input: Pick<BusinessProfile, 'name' | 'category' | 'description' | 'imageUri'>) => Promise<void>;
  addBusinessProduct: (name: string, priceRwf: number) => Promise<void>;
  removeBusinessProduct: (id: string) => Promise<void>;
  clearLocalData: () => Promise<void>;
  /** Records that a main feature was used (counts toward the Code Hills 1002 offer). */
  markExplored: (feature: ExploreFeature) => void;
  /** The one-time "offer unlocked" pop-up has been shown. */
  markJoinPromptShown: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const toggle = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

// ─── Sync server-side user data into local state ──────────────────────────────

async function hydrateUserData(userId: string): Promise<Partial<AppData>> {
  if (config.useMockData) return {};
  try {
    const [favorites, bookmarks, unlockedStories, orders, business] = await Promise.allSettled([
      fetchFavoriteIds(),
      fetchBookmarkIds(),
      fetchUnlockedStoryIds(),
      fetchOrders(),
      fetchBusiness(),
    ]);
    // Only fetches that succeeded overwrite local data; a failed one keeps what the device has.
    const result: Partial<AppData> = {};
    if (favorites.status === 'fulfilled') result.favorites = favorites.value;
    if (bookmarks.status === 'fulfilled') result.bookmarks = bookmarks.value;
    if (unlockedStories.status === 'fulfilled') result.unlockedStories = unlockedStories.value;
    if (orders.status === 'fulfilled') result.orders = orders.value;
    if (business.status === 'fulfilled') result.business = business.value;
    return result;
  } catch {
    return {};
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(defaultAppData);
  const [ready, setReady] = useState(false);
  const hydrated = useRef(false);

  // ── Boot: load local storage, then try to restore session from backend ──────
  useEffect(() => {
    let active = true;
    (async () => {
      const stored = await loadAppData();
      // "Remember me" off: the session does not survive an app restart.
      let initial = stored.preferences.rememberMe ? stored : { ...stored, user: null };

      if (!config.useMockData) {
        if (initial.user) {
          // A persisted user alone can go stale — the stored tokens may have been
          // cleared after a failed refresh, or the refresh token rotated/revoked.
          // Without a refresh token the session can never be renewed, so treat the
          // user as logged out instead of leaving them in a 401-on-every-call state.
          const refreshToken = await tokenStorage.getRefreshToken();
          if (!refreshToken) initial = { ...initial, user: null };
        } else {
          // Try to restore the session via the refresh token.
          const restored = await httpAuth.refreshSession().catch(() => null);
          if (restored) initial = { ...initial, user: restored };
        }
      }

      if (!active) return;
      setData(initial);
      hydrated.current = true;
      setReady(true);
    })();
    return () => { active = false; };
  }, []);

  // Persist every change after hydration.
  useEffect(() => {
    if (hydrated.current) saveAppData(data);
  }, [data]);

  const update = useCallback((fn: (prev: AppData) => AppData) => setData((prev) => fn(prev)), []);

  // ── Session expiry: reset to the login screen when a token can't be renewed ──
  useEffect(() => {
    if (config.useMockData) return;
    setAuthExpiredHandler(() => {
      update((p) => ({
        ...defaultAppData,
        preferences: p.preferences,
        rememberedContact: p.rememberedContact,
      }));
      if (navigationRef.isReady()) {
        navigationRef.reset({ index: 0, routes: [{ name: 'Landing' }] });
      }
    });
    return () => setAuthExpiredHandler(null);
  }, [update]);

  // ── Auth ─────────────────────────────────────────────────────────────────────

  const signIn = useCallback<AppContextValue['signIn']>(
    async (contact, password, remember) => {
      const user = await authService.signIn(contact, password);
      update((p) => ({
        ...p,
        user,
        rememberedContact: remember ? contact.trim() : '',
        preferences: { ...p.preferences, rememberMe: remember },
      }));
      // Hydrate server-side data in the background
      if (!config.useMockData) {
        hydrateUserData(user.id).then((serverData) => {
          update((p) => ({ ...p, ...serverData }));
        });
      }
      return user;
    },
    [update],
  );

  const signUp = useCallback<AppContextValue['signUp']>(
    async (fullName, contact, password) => {
      const user = await authService.signUp(fullName, contact, password);
      update((p) => ({
        ...p,
        user,
        rememberedContact: contact.trim(),
        preferences: { ...p.preferences, rememberMe: true },
      }));
      return user;
    },
    [update],
  );

  const signInWithGoogle = useCallback(
    async (user: UserProfile) => {
      update((p) => ({
        ...p,
        user,
        rememberedContact: user.contact,
        preferences: { ...p.preferences, rememberMe: true },
      }));
      if (!config.useMockData) {
        hydrateUserData(user.id).then((serverData) => {
          update((p) => ({ ...p, ...serverData }));
        });
      }
    },
    [update],
  );

  const signOut = useCallback(async () => {
    await authService.signOut();
    update((p) => ({
      ...defaultAppData,
      preferences: p.preferences,
      rememberedContact: p.rememberedContact,
    }));
  }, [update]);

  const deleteAccount = useCallback(async () => {
    if (!data.user) return;
    await authService.deleteAccount(data.user.contact);
    update(() => defaultAppData);
  }, [data.user, update]);

  // ── Language ─────────────────────────────────────────────────────────────────

  const setLanguage = useCallback(
    (code: LanguageCode) => {
      update((p) => ({ ...p, preferences: { ...p.preferences, language: code } }));
      if (!config.useMockData) {
        httpAuth.updateLanguage(code).catch(() => { /* best effort */ });
      }
    },
    [update],
  );

  // ── Collections (optimistic local + background server sync) ─────────────────

  const toggleFavorite = useCallback(
    (id: string) => {
      update((p) => ({ ...p, favorites: toggle(p.favorites, id) }));
      if (!config.useMockData) {
        syncFavorite(id).catch(() => {
          // Roll back on error
          update((p) => ({ ...p, favorites: toggle(p.favorites, id) }));
        });
      }
    },
    [update],
  );

  const toggleBookmark = useCallback(
    (id: string) => {
      update((p) => ({ ...p, bookmarks: toggle(p.bookmarks, id) }));
      if (!config.useMockData) {
        syncBookmark(id).catch(() => {
          update((p) => ({ ...p, bookmarks: toggle(p.bookmarks, id) }));
        });
      }
    },
    [update],
  );

  const toggleSavedPlace = useCallback(
    (id: string) => update((p) => ({ ...p, savedPlaces: toggle(p.savedPlaces, id) })),
    [update],
  );

  // ── Cart ─────────────────────────────────────────────────────────────────────

  const addToCart = useCallback<AppContextValue['addToCart']>(
    (product, quantity = 1) => {
      const qty = Math.max(1, Math.min(99, Math.floor(quantity)));
      update((p) => {
        const existing = p.cart.find((c) => c.productId === product.id);
        if (existing) {
          return {
            ...p,
            cart: p.cart.map((c) =>
              c.productId === product.id ? { ...c, quantity: Math.min(99, c.quantity + qty) } : c,
            ),
          };
        }
        return {
          ...p,
          cart: [
            ...p.cart,
            {
              productId: product.id,
              name: product.name,
              priceRwf: product.priceRwf,
              image: product.image,
              imageUrl: product.imageUrl,
              rewardStoryId: product.rewardStoryId,
              quantity: qty,
            },
          ],
        };
      });
    },
    [update],
  );

  const setCartQuantity = useCallback(
    (productId: string, quantity: number) =>
      update((p) => ({
        ...p,
        cart:
          quantity <= 0
            ? p.cart.filter((c) => c.productId !== productId)
            : p.cart.map((c) =>
                c.productId === productId ? { ...c, quantity: Math.min(99, quantity) } : c,
              ),
      })),
    [update],
  );

  const removeFromCart = useCallback(
    (productId: string) => update((p) => ({ ...p, cart: p.cart.filter((c) => c.productId !== productId) })),
    [update],
  );

  // Latest data for async actions without re-creating callbacks on each change.
  const dataRef = useRef(data);
  useEffect(() => { dataRef.current = data; });

  const placeOrder = useCallback(
    async (delivery: DeliveryDetails, idempotencyKey: string) => {
      const current = dataRef.current;
      if (current.cart.length === 0) throw new Error('Your cart is empty');
      const order = await orderService.createOrder({
        lines: current.cart,
        delivery,
        shippingRwf: config.shippingRwf,
        unlockedStoryIds: current.unlockedStories,
        idempotencyKey,
      });
      update((p) => ({
        ...p,
        cart: [],
        // A retried request can return an order we already have.
        orders: [order, ...p.orders.filter((o) => o.id !== order.id)],
        unlockedStories:
          order.rewardStoryId && !p.unlockedStories.includes(order.rewardStoryId)
            ? [...p.unlockedStories, order.rewardStoryId]
            : p.unlockedStories,
      }));
      return order;
    },
    [update],
  );

  // ── Business ──────────────────────────────────────────────────────────────────

  const saveBusiness = useCallback<AppContextValue['saveBusiness']>(
    async (input) => {
      if (!config.useMockData) {
        const saved = await apiSaveBusiness(input);
        update((p) => ({ ...p, business: saved }));
      } else {
        update((p) => ({
          ...p,
          business: {
            name: input.name.trim(),
            category: input.category,
            description: input.description.trim(),
            imageUri: input.imageUri,
            createdAt: p.business?.createdAt ?? new Date().toISOString(),
            products: p.business?.products ?? [],
          },
        }));
      }
    },
    [update],
  );

  const addBusinessProduct = useCallback(
    async (name: string, priceRwf: number) => {
      if (!config.useMockData) {
        const product = await apiAddBusinessProduct(name, priceRwf);
        update((p) => {
          if (!p.business) return p;
          return { ...p, business: { ...p.business, products: [...p.business.products, product] } };
        });
      } else {
        const item: BusinessProduct = { id: makeId('bp'), name: name.trim(), priceRwf };
        update((p) => {
          if (!p.business) return p;
          return { ...p, business: { ...p.business, products: [...p.business.products, item] } };
        });
      }
    },
    [update],
  );

  const removeBusinessProduct = useCallback(
    async (id: string) => {
      if (!config.useMockData) {
        await apiRemoveBusinessProduct(id);
      }
      update((p) =>
        p.business
          ? { ...p, business: { ...p.business, products: p.business.products.filter((x) => x.id !== id) } }
          : p,
      );
    },
    [update],
  );

  // ── Reset ─────────────────────────────────────────────────────────────────────

  const clearLocalData = useCallback(async () => {
    await clearAppData();
    setData(defaultAppData);
  }, []);

  // ── Code Hills 1002 offer progress ──────────────────────────────────────────

  const markExplored = useCallback(
    (feature: ExploreFeature) =>
      update((p) => {
        const next = markFeature(p.joinCodeHills, feature);
        return next === p.joinCodeHills ? p : { ...p, joinCodeHills: next };
      }),
    [update],
  );

  const markJoinPromptShown = useCallback(
    () =>
      update((p) =>
        p.joinCodeHills.promptShown ? p : { ...p, joinCodeHills: { ...p.joinCodeHills, promptShown: true } },
      ),
    [update],
  );

  // ── Derived ───────────────────────────────────────────────────────────────────

  const cartCount    = useMemo(() => data.cart.reduce((n, c) => n + c.quantity, 0), [data.cart]);
  const cartSubtotal = useMemo(() => data.cart.reduce((n, c) => n + c.priceRwf * c.quantity, 0), [data.cart]);

  const value = useMemo<AppContextValue>(
    () => ({
      ready, data, cartCount, cartSubtotal,
      signIn, signUp, signInWithGoogle, signOut, deleteAccount,
      toggleFavorite, toggleBookmark, toggleSavedPlace,
      addToCart, setCartQuantity, removeFromCart,
      placeOrder, setLanguage,
      saveBusiness, addBusinessProduct, removeBusinessProduct,
      clearLocalData, markExplored, markJoinPromptShown,
    }),
    [
      ready, data, cartCount, cartSubtotal,
      signIn, signUp, signInWithGoogle, signOut, deleteAccount,
      toggleFavorite, toggleBookmark, toggleSavedPlace,
      addToCart, setCartQuantity, removeFromCart,
      placeOrder, setLanguage,
      saveBusiness, addBusinessProduct, removeBusinessProduct,
      clearLocalData, markExplored, markJoinPromptShown,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
