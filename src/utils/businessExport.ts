/**
 * Plain-text versions of the business plan and model, for sharing by WhatsApp, email or notes.
 * Self-contained (type-only imports) so Node's test runner can load it directly.
 */
import type { BusinessModelCanvas, BusinessPlan } from '../services/businessAi';

const rwf = (n: number) => `RWF ${Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

function section(title: string, lines: string[]): string {
  const body = lines.filter((l) => l.trim()).map((l) => `• ${l}`);
  return body.length ? `${title.toUpperCase()}\n${body.join('\n')}` : '';
}

const FOOTER =
  'AI-generated suggestions made with the CodeHills app. Amounts are estimates; confirm registration and tax requirements with RDB and RRA.';

export function planToText(businessName: string, plan: BusinessPlan): string {
  const total = plan.startupCosts.reduce((n, c) => n + (Number(c.costRwf) || 0), 0);
  return [
    `${businessName} — business plan`,
    plan.summary,
    plan.valueProposition ? `WHAT MAKES US DIFFERENT\n${plan.valueProposition}` : '',
    section('Customers', plan.targetCustomers),
    section('Raw materials', plan.rawMaterials.map((m) => `${m.name}: ${m.sourcing}`)),
    section('Products', plan.productIdeas.map((p) => `${p.name} (${rwf(p.priceRwf)}): ${p.description}`)),
    section('Start-up costs', [...plan.startupCosts.map((c) => `${c.item}: ${rwf(c.costRwf)}`), ...(total ? [`Total: ${rwf(total)}`] : [])]),
    section('Marketing', plan.marketing),
    section('Operations', plan.operations),
    section('Risks', plan.risks),
    section('Next steps', plan.nextSteps),
    FOOTER,
  ]
    .filter(Boolean)
    .join('\n\n');
}

export const MODEL_TITLES: Record<keyof BusinessModelCanvas, string> = {
  keyPartners: 'Key partners',
  keyActivities: 'Key activities',
  keyResources: 'Key resources',
  valuePropositions: 'Value propositions',
  customerRelationships: 'Customer relationships',
  channels: 'Channels',
  customerSegments: 'Customer segments',
  costStructure: 'Cost structure',
  revenueStreams: 'Revenue streams',
};

export function modelToText(businessName: string, model: BusinessModelCanvas): string {
  const blocks = (Object.keys(MODEL_TITLES) as (keyof BusinessModelCanvas)[]).map((k) => section(MODEL_TITLES[k], model[k] ?? []));
  return [`${businessName} — business model`, ...blocks, FOOTER].filter(Boolean).join('\n\n');
}
