// Taiwan FDA open data, converted by scripts/build_tw_data.py and published with the web app.
import type { PillColor, PillShape } from './types';

const IMAGE_PREFIX = 'https://mcp.fda.gov.tw/insert/shapeImg/';
// Small previews made by scripts/build_thumbnails.py during deployment.
const THUMB_PREFIX = 'https://coherent17.github.io/pillpal/thumbs/';

export interface TwDrug {
  id: string;
  zh?: string;
  en?: string;
  use?: string;
  ing?: string[];
  cat?: string;
  form?: string;
  colors?: string[];
  shapes?: string[];
  mark?: string;
  img?: string;
}

export interface TwData {
  updated: string;
  drugs: TwDrug[];
}

export const imageUrl = (drug: TwDrug) => (drug.img ? IMAGE_PREFIX + drug.img : undefined);

export const thumbnailUrl = (drug: TwDrug) => (drug.img ? `${THUMB_PREFIX}${drug.img.split('?')[0]}.webp` : undefined);

const COLORS: Record<string, PillColor> = {
  白: 'White', 黃: 'Yellow', 橘: 'Orange', 粉: 'Pink', 紅: 'Red', 藍: 'Blue', 綠: 'Green', 紫: 'Purple', 棕: 'Brown', 灰: 'Gray',
};

const SHAPES: Record<string, PillShape> = { 圓形: 'Round', 橢圓形: 'Oval', 膠囊: 'Capsule', 四邊形: 'Square' };

export const pillColor = (drug: TwDrug): PillColor => COLORS[drug.colors?.[0] ?? ''] ?? 'Other';
export const pillShape = (drug: TwDrug): PillShape => SHAPES[drug.shapes?.[0] ?? ''] ?? 'Other';

const normalize = (text = '') => text.normalize('NFKC').toLowerCase();
const isOverTheCounter = (drug: TwDrug) => /指示|成藥/.test(drug.cat ?? '');

export function categoryLabel(drug: TwDrug): string {
  if (/指示/.test(drug.cat ?? '')) return '指示藥';
  if (/成藥/.test(drug.cat ?? '')) return '成藥';
  if (/處方|醫師/.test(drug.cat ?? '')) return '處方藥';
  return drug.cat || '未分類';
}

const indexed = new WeakMap<TwDrug, { zh: string; en: string; use: string; ing: string }>();

/** Normalising 18,000 records is slow on phones, so each one is done only once. */
function index(drug: TwDrug) {
  let entry = indexed.get(drug);
  if (!entry) {
    entry = { zh: normalize(drug.zh), en: normalize(drug.en), use: normalize(drug.use), ing: normalize(drug.ing?.join('\n')) };
    indexed.set(drug, entry);
  }
  return entry;
}

/** Higher scores first; zero means no match. */
function rank(drugs: TwDrug[], score: (drug: TwDrug) => number): TwDrug[] {
  return drugs
    .map((drug) => ({ drug, score: score(drug) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || (a.drug.zh ?? '').length - (b.drug.zh ?? '').length)
    .map((r) => r.drug);
}

export function searchByName(drugs: TwDrug[], term: string): TwDrug[] {
  const q = normalize(term).trim();
  if (!q) return [];
  return rank(drugs, (d) => {
    const { zh, en, ing } = index(d);
    const names = [zh, en];
    const base = names.some((n) => n.startsWith(q))
      ? 6
      : names.some((n) => n.includes(q))
        ? 4
        : ing.includes(q)
          ? 2
          : 0;
    return base && base + (d.img ? 1 : 0);
  });
}

/** Over-the-counter medicines are listed before prescription-only ones. */
export function searchBySymptom(drugs: TwDrug[], term: string): TwDrug[] {
  const q = normalize(term).trim();
  if (!q) return [];
  return rank(drugs, (d) => (index(d).use.includes(q) ? 1 + (isOverTheCounter(d) ? 2 : 0) + (d.img ? 1 : 0) : 0));
}

export function searchByLook(drugs: TwDrug[], look: { color?: PillColor; shape?: PillShape; mark?: string }): TwDrug[] {
  const mark = normalize(look.mark).replace(/\s/g, '');
  if (!look.color && !look.shape && !mark) return [];
  return rank(drugs, (d) => {
    if (!d.img) return 0;
    if (look.color && !d.colors?.some((c) => (COLORS[c] ?? 'Other') === look.color)) return 0;
    if (look.shape && !d.shapes?.some((s) => (SHAPES[s] ?? 'Other') === look.shape)) return 0;
    if (mark && !normalize(d.mark).replace(/\s/g, '').includes(mark)) return 0;
    // Pills with a single matching color are more likely what the user is holding.
    return d.colors?.length === 1 ? 2 : 1;
  });
}

/** "ACETAMINOPHEN (EQ TO PARACETAMOL)" becomes "ACETAMINOPHEN", which openFDA understands. */
export function ingredientNames(drug: TwDrug): string[] {
  const names = (drug.ing ?? []).map((i) => i.replace(/\(.*?(\)|$)/g, ' ').replace(/\s+/g, ' ').trim());
  return [...new Set(names.filter(Boolean))];
}

/** Splits an indication into short bullet points, keeping bracketed lists together. */
export function indicationPoints(text = ''): string[] {
  return text.split(/[。；;\n]+/).map((s) => s.trim()).filter(Boolean);
}
