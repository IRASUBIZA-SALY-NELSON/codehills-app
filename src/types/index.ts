import type { JoinProgress } from '../utils/codeHills';
import type { ImageKey } from '../data/images';

export type StoryCategory = string;

export interface Story {
  id: string;
  title: string;
  subtitle: string;
  category: StoryCategory;
  summary: string;
  /** Paragraphs of the narrative. */
  body: string[];
  tags: string[];
  image: ImageKey;
  imageUrl?: string;
  gallery: ImageKey[];
  relatedStoryIds: string[];
  location?: string;
  explorerCategory?: string;
  /** True while the content is sample text and not verified heritage material. */
  isDemo: boolean;
  sourceNote?: string;
  /** Published sources the story is based on. */
  sources?: { title: string; url: string }[];
  imageCredit?: ImageCredit | null;
}

export type ProductCategory = 'Handicrafts' | 'Food & Drinks' | 'Art';

export interface Artisan {
  name: string;
  location: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  category: ProductCategory;
  categoryId: string;
  priceRwf: number;
  currency: 'RWF';
  image: ImageKey;
  imageUrl?: string;
  gallery: ImageKey[];
  craftsmanship: string;
  tags: string[];
  artisan: Artisan;
  sellerName: string;
  isActive: boolean;
  /** Story unlocked when this product is part of a confirmed order. */
  rewardStoryId: string;
  isDemo: boolean;
}

export type DestinationCategory = 'Nature' | 'Lakes' | 'Culture' | 'City';

/** Attribution for a licensed photo (e.g. Wikimedia Commons). */
export interface ImageCredit {
  author: string;
  license: string;
  licenseUrl?: string;
  /** Page where the licence can be checked. */
  sourceUrl: string;
}

export interface Destination {
  id: string;
  name: string;
  /** Kinyarwanda name, when a published source gives one. */
  nameRw?: string | null;
  category: DestinationCategory;
  summary: string;
  description: string;
  latitude: number;
  longitude: number;
  district?: string | null;
  province?: string | null;
  howToGetThere?: string | null;
  bestTime?: string | null;
  officialUrl?: string | null;
  /** URLs the facts on this page come from. */
  sources?: string[];
  image: ImageKey;
  imageUrl?: string;
  imageCredit?: ImageCredit | null;
  isDemo: boolean;
}

export type EventCategory = 'Festival' | 'Coffee' | 'Culture' | 'Holiday' | 'Business' | 'Sport' | 'Commemoration';

/** confirmed by the organiser · recurring date (e.g. public holiday) · not announced yet */
export type EventDateStatus = 'confirmed' | 'recurring' | 'tba';

export interface EventItem {
  id: string;
  title: string;
  category: EventCategory;
  /** Venue name, or "Nationwide" */
  location: string;
  dateLabel: string;
  /** "YYYY-MM-DD" for all-day events (Kigali day), ISO date-time otherwise; null when TBA. */
  startsAt?: string | null;
  endsAt?: string | null;
  dateStatus?: EventDateStatus;
  /** For TBA events, e.g. "September" */
  typicalMonth?: string | null;
  /** For recurring events, e.g. "Every 1 July" */
  recurrence?: string | null;
  district?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  organizer?: string | null;
  officialUrl?: string | null;
  ticketUrl?: string | null;
  isFree?: boolean | null;
  /** Ideas for local businesses around the event. */
  opportunities?: string | null;
  sources?: string[];
  summary: string;
  description: string;
  image: ImageKey;
  imageUrl?: string;
  imageCredit?: ImageCredit | null;
  isDemo: boolean;
}

export interface CartItem {
  productId: string;
  name: string;
  priceRwf: number;
  image: ImageKey;
  imageUrl?: string;
  rewardStoryId: string;
  quantity: number;
}

/** Pre-order contact and delivery details. Contact is by email only. */
export interface DeliveryDetails {
  fullName: string;
  email: string;
  district: string;
  address: string;
  note?: string;
  /** Orders saved by app versions before the email flow. */
  phone?: string;
  city?: string;
}

export type EmailDeliveryStatus = 'pending' | 'sent' | 'failed' | 'skipped';

export type PaymentMethod = 'cash_on_delivery' | 'mtn_momo' | 'airtel_money' | 'card';

export type OrderFulfillmentStatus =
  | 'pending'
  | 'confirmed'
  | 'fulfilled'
  | 'cancelled'
  | 'placed'
  | 'preparing'
  | 'shipped'
  | 'delivered';
export type OrderPaymentStatus =
  | 'unpaid'
  | 'pending'
  | 'paid'
  | 'failed'
  | 'sandbox_unpaid'
  | 'demo_no_payment';

export interface Order {
  id: string;
  createdAt: string;
  lines: CartItem[];
  subtotalRwf: number;
  shippingRwf: number;
  totalRwf: number;
  currency: 'RWF';
  delivery: DeliveryDetails;
  status: OrderFulfillmentStatus | 'demo_placed';
  paymentStatus: OrderPaymentStatus;
  paymentMethod: PaymentMethod;
  isDemo: boolean;
  rewardStoryId: string | null;
  /** Whether the confirmation email reached the customer (server-reported). */
  emailStatus?: { admin: EmailDeliveryStatus | null; customer: EmailDeliveryStatus | null };
}

export interface BusinessProduct {
  id: string;
  name: string;
  priceRwf: number;
}

export interface BusinessProfile {
  id?: string;
  name: string;
  category: string;
  description: string;
  imageUri?: string;
  createdAt: string;
  products: BusinessProduct[];
}

export interface BusinessOrder {
  id: string;
  customer: string;
  item: string;
  totalRwf: number;
  status: 'New' | 'Preparing' | 'Delivered';
}

export interface LearningResource {
  id: string;
  title: string;
  summary: string;
  body: string[];
  isDemo: boolean;
}

export interface UserProfile {
  id: string;
  fullName: string;
  contact: string;
  authProvider: 'password' | 'google';
  isDemo: boolean;
}

export type LanguageCode = 'en' | 'rw' | 'fr';

export interface Preferences {
  language: LanguageCode;
  rememberMe: boolean;
}

export interface AppData {
  user: UserProfile | null;
  preferences: Preferences;
  rememberedContact: string;
  cart: CartItem[];
  favorites: string[];
  bookmarks: string[];
  savedPlaces: string[];
  orders: Order[];
  unlockedStories: string[];
  business: BusinessProfile | null;
  /** Which main features were used, for unlocking the Code Hills 1002 offer. Device only. */
  joinCodeHills: JoinProgress;
}
