/**
 * Researched facts for the business toolkit: registration steps, tax facts, financing and
 * cultural practices. Every item carries the official pages it came from.
 * Source of truth: docs/content-sources/business.json (copied to src/data/content/).
 */
import raw from './content/business.json';

export interface ChecklistStep {
  id: string;
  title: string;
  detail: string;
  who: string;
  url?: string | null;
  sources: string[];
}

export interface TaxFact {
  id: string;
  label: string;
  value: string;
  detail: string;
  sources: string[];
}

export interface FinancingOption {
  id: string;
  name: string;
  type: string;
  detail: string;
  url?: string | null;
  sources: string[];
}

export interface CultureTerm {
  id: string;
  term: string;
  meaning: string;
  detail: string;
  sources: string[];
}

interface Toolkit {
  checklist: ChecklistStep[];
  taxFacts: TaxFact[];
  financing: FinancingOption[];
  culture: CultureTerm[];
}

const data = raw as unknown as Toolkit;

export const registrationChecklist: ChecklistStep[] = data.checklist ?? [];
export const taxFacts: TaxFact[] = data.taxFacts ?? [];
export const financingOptions: FinancingOption[] = data.financing ?? [];
export const cultureTerms: CultureTerm[] = data.culture ?? [];
