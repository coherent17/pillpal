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
    brandName: raw.openfda?.brand_name?.[0] ?? '未知品名',
    genericName: raw.openfda?.generic_name?.[0] ?? '',
    uses: text(raw.indications_and_usage, raw.purpose),
    sideEffects: text(raw.adverse_reactions, raw.stop_use),
    warnings: text(raw.boxed_warning, raw.warnings, raw.warnings_and_cautions, raw.do_not_use),
  };
}

const answers = new Map<string, Promise<any[]>>();

/** Repeating a search is instant while the app stays open. */
function getResults(url: string): Promise<any[]> {
  let answer = answers.get(url);
  if (!answer) {
    answer = request(url);
    answers.set(url, answer);
    answer.catch(() => answers.delete(url));
  }
  return answer;
}

async function request(url: string): Promise<any[]> {
  const response = await fetch(url);
  if (response.status === 404) return []; // openFDA's way of saying "no matches"
  if (response.status === 429) throw new Error('查詢次數過多，請一分鐘後再試。');
  if (!response.ok) throw new Error(`藥品資料庫發生錯誤（${response.status}）。`);
  return (await response.json()).results ?? [];
}

export async function searchDrugs(mode: SearchMode, term: string): Promise<DrugInfo[]> {
  if (!cleanTerm(term)) throw new Error('此查詢需使用英文。');
  const query = encodeURIComponent(buildSearch(mode, term));
  return (await getResults(`${BASE}/label.json?search=${query}&limit=20`)).map(toDrugInfo);
}

/** Most frequently reported reactions. Reports do not prove the drug caused them. */
export async function reportedReactions(genericName: string): Promise<{ term: string; count: number }[]> {
  const query = encodeURIComponent(`patient.drug.openfda.generic_name:"${cleanTerm(genericName)}"`);
  const results = await getResults(`${BASE}/event.json?search=${query}&count=patient.reaction.reactionmeddrapt.exact&limit=10`);
  return results.map((r) => ({ term: String(r.term).toLowerCase(), count: Number(r.count) }));
}

/** Breaks a long English label section into readable points. */
export function toPoints(text: string): string[] {
  return text
    .replace(/^\s*(\d+(\.\d+)?\s+)?(ADVERSE REACTIONS|WARNINGS AND PRECAUTIONS|WARNINGS)\s*/i, '')
    .replace(/\s*[•▪■●]\s*/g, '\n')
    .replace(/([.;])\s+(?=[A-Z(])/g, '$1\n')
    .split('\n')
    .map((point) => point.trim())
    .filter((point) => point.length > 3);
}

/** Splits long text at word boundaries, because the translation service limits each request. */
export function chunkText(text: string, max = 450): string[] {
  const chunks: string[] = [];
  let rest = text.trim();
  while (rest.length > max) {
    const space = rest.lastIndexOf(' ', max);
    const cut = space > max / 2 ? space : max;
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  return rest ? [...chunks, rest] : chunks;
}
