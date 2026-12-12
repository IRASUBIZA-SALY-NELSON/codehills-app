/**
 * Gemini AI service — the single entry point for every AI feature in the app.
 *
 * This module must never call a generative-AI provider directly: any key in a
 * React Native bundle is extractable. AI generation belongs behind an
 * authenticated backend endpoint with server-only credentials.
 */

/** Direct client-side AI is intentionally disabled to protect provider keys. */
export function isGeminiConfigured(): boolean {
  return false;
}

// ─── Types ────────────────────────────────────────────────────────────────────

/** The business details every generator works from. */
export interface BusinessPlanInput {
  name: string;
  category: string;
  description: string;
  materials: string[];
}

export interface GeminiCallOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface BusinessPlan {
  summary: string;
  targetCustomers: string[];
  valueProposition: string;
  rawMaterials: { name: string; sourcing: string }[];
  productIdeas: { name: string; description: string; priceRwf: number }[];
  startupCosts: { item: string; costRwf: number }[];
  marketing: string[];
  operations: string[];
  risks: string[];
  nextSteps: string[];
}

/** The nine building blocks of a Business Model Canvas. */
export interface BusinessModelCanvas {
  keyPartners: string[];
  keyActivities: string[];
  keyResources: string[];
  valuePropositions: string[];
  customerRelationships: string[];
  channels: string[];
  customerSegments: string[];
  costStructure: string[];
  revenueStreams: string[];
}

// ─── Transport ────────────────────────────────────────────────────────────────

// ─── Generators ───────────────────────────────────────────────────────────────

/** Generates a full starter business plan from the owner's details. */
export async function generateBusinessPlan(
  input: BusinessPlanInput,
  opts: GeminiCallOptions = {},
): Promise<BusinessPlan> {
  void opts;
  return demoPlan(input);
}

/** Generates a Business Model Canvas from the owner's details. */
export async function generateBusinessModel(
  input: BusinessPlanInput,
  opts: GeminiCallOptions = {},
): Promise<BusinessModelCanvas> {
  void opts;
  return demoModel(input);
}

/**
 * Generates a short business description (2–3 sentences) from the selected
 * raw materials and category — used to pre-fill the create-business form.
 */
export async function generateBusinessDescription(
  materials: string[],
  category: string,
  businessName?: string,
): Promise<string> {
  return demoDescription(materials, category, businessName);
}

// ─── Demo fallbacks (used when no API key is configured) ──────────────────────

function demoDescription(materials: string[], category: string, businessName?: string): string {
  const name = businessName?.trim() || 'this business';
  const mats = materials.length > 0 ? materials.join(', ') : 'local Rwandan materials';
  return (
    `${name} is a ${category} venture rooted in Rwanda's rich natural heritage, ` +
    `crafting premium products from locally sourced ${mats}. ` +
    `By working directly with Rwandan farmers and cooperatives, the business ensures fair trade practices ` +
    `while delivering authentic, high-quality goods that celebrate the flavours and traditions of Rwanda. ` +
    `With a focus on sustainable production and community impact, ${name} connects local artisans ` +
    `with customers who value culture, quality, and purpose.`
  );
}

function demoPlan(input: BusinessPlanInput): BusinessPlan {
  const name = input.name || 'Your Business';
  const mats = input.materials.length ? input.materials : ['local Rwandan materials'];
  return {
    summary:
      `${name} is a ${input.category} business in Rwanda that transforms ${mats.join(', ')} ` +
      `into premium products for local and export markets. ` +
      `Rooted in Rwandan heritage, it combines quality craftsmanship with sustainable sourcing.`,
    targetCustomers: [
      'Local households and markets in Kigali and nearby towns',
      'Hotels and restaurants seeking locally produced goods',
      'Export buyers and diaspora customers interested in Rwandan products',
      'NGOs and cooperatives supporting Rwandan smallholder farmers',
    ],
    valueProposition:
      `${name} offers authentic, traceable Rwandan products made from the finest local raw materials, ` +
      `giving customers quality they can trust and a story they can share.`,
    rawMaterials: mats.slice(0, 5).map((m) => ({
      name: m,
      sourcing: 'Source directly from local cooperatives and farmers in the surrounding provinces.',
    })),
    productIdeas: [
      { name: `Premium ${mats[0]} Pack`, description: 'Packaged for retail sale in supermarkets and online.', priceRwf: 8000 },
      { name: `${mats[0]} Gift Set`, description: 'Curated gift box targeted at hotels and tourist shops.', priceRwf: 25000 },
      { name: `Artisan ${mats[0]} Collection`, description: 'Small-batch, handcrafted product for export and premium buyers.', priceRwf: 45000 },
      { name: 'Wholesale Bulk Supply', description: 'Bulk orders for restaurants, caterers, and distributors.', priceRwf: 150000 },
    ],
    startupCosts: [
      { item: 'Initial raw material stock', costRwf: 200000 },
      { item: 'Basic processing and packaging equipment', costRwf: 350000 },
      { item: 'Business registration and licenses', costRwf: 80000 },
      { item: 'Branding, labels and marketing materials', costRwf: 60000 },
      { item: 'First month operational costs (transport, phone, etc.)', costRwf: 50000 },
    ],
    marketing: [
      'Create a WhatsApp Business profile and share products with local groups.',
      'Sell at local markets (Kimironko, Nyabugogo) on weekends to build awareness.',
      'Partner with hotels and guesthouses in Kigali to supply directly.',
      'Use Instagram and Facebook to post product photos and customer stories.',
      'Offer free samples to key decision-makers and cooperatives.',
    ],
    operations: [
      'Source raw materials weekly from trusted local farmers and cooperatives.',
      'Process and package products in a clean, dedicated workspace.',
      'Keep a simple stock register to track inventory and sales.',
      'Deliver orders within 24–48 hours using moto delivery in Kigali.',
      'Review pricing and stock every month and adjust based on demand.',
    ],
    risks: [
      'Seasonal supply fluctuations — build a small buffer stock during harvest season.',
      'Price competition from established brands — differentiate with quality and story.',
      'Cash flow gaps between purchasing materials and receiving payment — negotiate credit terms.',
      'Quality inconsistency — establish clear supplier standards and inspect every batch.',
    ],
    nextSteps: [
      'Register your business with RDB (Rwanda Development Board) online at rdb.rw.',
      'Open a dedicated business bank account to separate personal and business funds.',
      `Place your first small test order of ${mats[0]} and produce a sample batch.`,
      'Get feedback from five potential customers before scaling up production.',
      'Apply for a small business loan or grant from BRD or a local microfinance institution.',
    ],
  };
}

function demoModel(input: BusinessPlanInput): BusinessModelCanvas {
  const name = input.name || 'Your Business';
  const mats = input.materials.length ? input.materials : ['local Rwandan materials'];
  return {
    keyPartners: [
      `Local farmers and cooperatives supplying ${mats.join(', ')}`,
      'Rwanda Development Board (RDB) and sector associations',
      'Packaging and transport suppliers in Kigali',
      'Microfinance institutions and business support programmes',
    ],
    keyActivities: [
      'Sourcing and quality-checking raw materials from local suppliers',
      'Processing, packaging and labelling products',
      'Selling through markets, online channels and partner outlets',
    ],
    keyResources: [
      'Skilled founders and staff',
      'Processing and packaging equipment',
      'Brand, recipes and product know-how',
    ],
    valuePropositions: [
      `${name} offers authentic Rwandan products made from traceable local materials.`,
      'Consistent quality at fair prices for customers.',
      'Every purchase supports local farmers and artisans.',
    ],
    customerRelationships: [
      'Personal service over WhatsApp Business and at local markets',
      'Repeat-customer offers and community referrals',
    ],
    channels: [
      'Local markets such as Kimironko and Nyabugogo',
      'WhatsApp Business and social media',
      'Hotels, restaurants and retail shops',
    ],
    customerSegments: [
      'Households in Kigali and nearby towns',
      'Hotels, restaurants and cafés',
      'Diaspora and export buyers',
    ],
    costStructure: [
      'Raw material purchases (largest cost)',
      'Packaging, transport and labour',
      'Licences, marketing and equipment upkeep',
    ],
    revenueStreams: [
      'Direct retail sales at markets and online',
      'Wholesale orders from businesses',
      'Gift sets and seasonal bulk orders',
    ],
  };
}
