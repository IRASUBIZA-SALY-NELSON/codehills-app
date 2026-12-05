/**
 * Prompts and response parsing for the business builder's AI features.
 * Moved here from the app so the Gemini key never ships in the app bundle.
 */

const GUARDRAILS = `Use Rwandan francs (RWF) for every amount and keep everything specific to Rwanda.
Do not state laws, registration fees, tax rates or deadlines; where official steps matter, tell the owner to check with RDB (Rwanda Development Board) or RRA (Rwanda Revenue Authority).
Give prices and costs as rough estimates. Be warm, practical and respectful of Rwandan culture.`;

function contextBlock(input) {
  return `Business name: ${input.name}
Category: ${input.category}
Description: ${input.description || 'not given'}
Raw materials the owner wants to use: ${input.materials.length ? input.materials.join(', ') : 'not specified'}`;
}

export function planPrompt(input) {
  return `You are a business advisor for small entrepreneurs in Rwanda.

Write a practical, realistic starter business plan for this business. Keep each text item to one or two short sentences.
${GUARDRAILS}

${contextBlock(input)}

Reply with ONLY a JSON object in exactly this shape:
{
  "summary": string,
  "targetCustomers": string[],
  "valueProposition": string,
  "rawMaterials": [{ "name": string, "sourcing": string }],
  "productIdeas": [{ "name": string, "description": string, "priceRwf": number }],
  "startupCosts": [{ "item": string, "costRwf": number }],
  "marketing": string[],
  "operations": string[],
  "risks": string[],
  "nextSteps": string[]
}

Give 3 to 5 items in each list.`;
}

export function modelPrompt(input) {
  return `You are a business advisor for small entrepreneurs in Rwanda.

Create a Business Model Canvas for this business, covering the nine building blocks below. Keep each item to one short sentence.
${GUARDRAILS}

${contextBlock(input)}

Reply with ONLY a JSON object in exactly this shape:
{
  "keyPartners": string[],
  "keyActivities": string[],
  "keyResources": string[],
  "valuePropositions": string[],
  "customerRelationships": string[],
  "channels": string[],
  "customerSegments": string[],
  "costStructure": string[],
  "revenueStreams": string[]
}

Give 3 to 5 items in each list.`;
}

export function descriptionPrompt(input) {
  const nameHint = input.name ? ` called "${input.name}"` : '';
  return `You are a helpful business advisor specialising in Rwandan small businesses.

Write a short, compelling business description (2 to 3 sentences) for a ${input.category} business${nameHint} in Rwanda that uses these raw materials: ${input.materials.join(', ') || 'local materials'}.
Explain what it offers, mention the materials, and its connection to Rwandan culture. Warm, professional tone.
Do not invent awards, certifications or partnerships.

Return only the description text, with no headings, bullet points or extra formatting.`;
}

// ─── Parsing (never trust the model's shape) ──────────────────────────────────

const stripFence = (raw) => raw.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
const list = (v) => (Array.isArray(v) ? v : []);
const text = (v, max = 600) => (v == null ? '' : String(v).slice(0, max));
const strings = (v) => list(v).map((x) => text(x)).filter(Boolean).slice(0, 8);
const rwf = (v) => {
  const n = Math.round(Number(v) || 0);
  return Math.min(Math.max(n, 0), 10_000_000_000);
};

export function parsePlan(raw) {
  const j = JSON.parse(stripFence(raw));
  return {
    summary: text(j.summary, 1200),
    targetCustomers: strings(j.targetCustomers),
    valueProposition: text(j.valueProposition, 800),
    rawMaterials: list(j.rawMaterials).slice(0, 8).map((m) => ({ name: text(m?.name, 100), sourcing: text(m?.sourcing) })),
    productIdeas: list(j.productIdeas).slice(0, 8).map((p) => ({ name: text(p?.name, 100), description: text(p?.description), priceRwf: rwf(p?.priceRwf) })),
    startupCosts: list(j.startupCosts).slice(0, 12).map((c) => ({ item: text(c?.item, 120), costRwf: rwf(c?.costRwf) })),
    marketing: strings(j.marketing),
    operations: strings(j.operations),
    risks: strings(j.risks),
    nextSteps: strings(j.nextSteps),
  };
}

const CANVAS_KEYS = ['keyPartners', 'keyActivities', 'keyResources', 'valuePropositions', 'customerRelationships', 'channels', 'customerSegments', 'costStructure', 'revenueStreams'];

export function parseModel(raw) {
  const j = JSON.parse(stripFence(raw));
  return Object.fromEntries(CANVAS_KEYS.map((k) => [k, strings(j[k])]));
}
