const BASE = 'https://api.fda.gov/drug';

export type SearchMode = 'name' | 'symptom' | 'sideEffect';

export interface DrugInfo {
  id: string;
  brandName: string;
  genericName: string;
  uses: string;
  sideEffects: string;
  warnings: string;
}

/** openFDA is English only. Strips anything that could change the query syntax. */
export function cleanTerm(term: string): string {
  return term.replace(/[^a-zA-Z0-9 -]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function buildSearch(mode: SearchMode, term: string): string {
  const q = `"${cleanTerm(term)}"`;
  if (mode === 'name') return `openfda.brand_name:${q} openfda.generic_name:${q}`;
  const fields =
    mode === 'symptom' ? `indications_and_usage:${q}` : `(adverse_reactions:${q} stop_use:${q} warnings:${q})`;
  return `${fields} AND _exists_:openfda.generic_name`;
}

const text = (...fields: unknown[]) =>
  fields
    .flatMap((field) => (Array.isArray(field) ? field : []))
    .join('\n\n')
    .trim();

export function toDrugInfo(raw: any): DrugInfo {
  return {
    id: String(raw.id),
    brandName: raw.openfda?.brand_name?.[0] ?? 'Unknown brand',
    genericName: raw.openfda?.generic_name?.[0] ?? '',
    uses: text(raw.indications_and_usage, raw.purpose),
    sideEffects: text(raw.adverse_reactions, raw.stop_use),
    warnings: text(raw.boxed_warning, raw.warnings, raw.warnings_and_cautions, raw.do_not_use),
  };
}

async function getResults(url: string): Promise<any[]> {
  const response = await fetch(url);
  if (response.status === 404) return []; // openFDA's way of saying "no matches"
  if (response.status === 429) throw new Error('Too many searches. Please wait a minute and try again.');
  if (!response.ok) throw new Error(`The drug database returned an error (${response.status}).`);
  return (await response.json()).results ?? [];
}

export async function searchDrugs(mode: SearchMode, term: string): Promise<DrugInfo[]> {
  if (!cleanTerm(term)) throw new Error('Please type your search in English.');
  const query = encodeURIComponent(buildSearch(mode, term));
  return (await getResults(`${BASE}/label.json?search=${query}&limit=20`)).map(toDrugInfo);
}

/** Most frequently reported reactions. Reports do not prove the drug caused them. */
export async function reportedReactions(genericName: string): Promise<string[]> {
  const query = encodeURIComponent(`patient.drug.openfda.generic_name:"${cleanTerm(genericName)}"`);
  const results = await getResults(`${BASE}/event.json?search=${query}&count=patient.reaction.reactionmeddrapt.exact&limit=10`);
  return results.map((r) => `${String(r.term).toLowerCase()} (${r.count} reports)`);
}
