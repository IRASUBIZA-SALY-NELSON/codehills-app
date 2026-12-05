/**
 * AI helper for the business builder.
 *
 * Every request goes through our backend (`/api/ai/*`), which holds the Gemini key.
 * No AI key is ever bundled into the app.
 */
import { api, ApiError } from './apiClient';
import { config } from './config';

const TIMEOUT_MS = 60_000;

/** The business details every generator works from. */
export interface BusinessPlanInput {
  name: string;
  category: string;
  description: string;
  materials: string[];
}

export interface AiCallOptions {
  /** Callers check `signal.aborted` before using a result. */
  signal?: AbortSignal;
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

/** Turns server errors into a message the owner can act on. */
function friendly(e: unknown): Error {
  if (e instanceof ApiError) {
    if (e.status === 401) return new Error('Please sign in to use the AI assistant.');
    if (e.status === 429) return new Error('You have used the AI assistant a lot in the last hour. Please try again later.');
    if (e.status === 503) return new Error('The AI assistant is not available right now. You can still fill in your plan yourself.');
    if (e.code === 'TIMEOUT') return new Error('The AI assistant took too long to answer. Please try again.');
    return new Error(e.message);
  }
  return e instanceof Error ? e : new Error('Something went wrong. Please try again.');
}

async function post<T>(path: string, body: unknown): Promise<T> {
  if (config.useMockData) {
    throw new Error('The AI assistant needs a connection to the CodeHills server.');
  }
  try {
    return await api.post<T>(path, body, { timeout: TIMEOUT_MS });
  } catch (e) {
    throw friendly(e);
  }
}

const clean = (input: BusinessPlanInput) => ({
  name: input.name.trim(),
  category: input.category,
  description: input.description.trim().slice(0, 1500),
  materials: input.materials.slice(0, 20),
});

/** A starter business plan from the owner's details. */
export function generateBusinessPlan(input: BusinessPlanInput, _opts: AiCallOptions = {}): Promise<BusinessPlan> {
  return post<BusinessPlan>('/ai/business-plan', clean(input));
}

/** A Business Model Canvas from the owner's details. */
export function generateBusinessModel(input: BusinessPlanInput, _opts: AiCallOptions = {}): Promise<BusinessModelCanvas> {
  return post<BusinessModelCanvas>('/ai/business-model', clean(input));
}

/** A short (2–3 sentence) description used to pre-fill the create-business form. */
export async function generateBusinessDescription(materials: string[], category: string, businessName?: string): Promise<string> {
  const { description } = await post<{ description: string }>(
    '/ai/business-description',
    clean({ name: businessName ?? '', category, description: '', materials }),
  );
  return description;
}
