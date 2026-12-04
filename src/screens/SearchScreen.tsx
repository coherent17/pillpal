import { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { ActivityIndicator, Card, Searchbar, Text, TextInput, useTheme } from 'react-native-paper';

import { Bullets } from '../components/Bullets';
import { DrugCard } from '../components/DrugCard';
import { DrugDetail } from '../components/DrugDetail';
import { SideEffects } from '../components/SideEffects';
import { BigButton, ChoiceChip, styles } from '../components/ui';
import { searchDrugs, toPoints, type DrugInfo } from '../lib/openfda';
import { loadTwDrugs, searchByLook, searchByName, searchBySymptom, type TwData, type TwDrug } from '../lib/twdrugs';
import { PILL_COLORS, PILL_SHAPES, type Medicine, type PillColor, type PillShape } from '../lib/types';
import { COLOR_LABELS, COMMON_SYMPTOMS, SHAPE_LABELS, SIDE_EFFECTS } from '../lib/zh';

const MODES = [
  { mode: 'name', label: '藥名' },
  { mode: 'symptom', label: '症狀' },
  { mode: 'look', label: '外觀' },
  { mode: 'sideEffect', label: '副作用' },
] as const;

type Mode = (typeof MODES)[number]['mode'];

const PAGE = 10;

type Results = { kind: 'tw'; drugs: TwDrug[]; updated: string } | { kind: 'us'; drugs: DrugInfo[]; term: string };

/** One US label found by side effect: the matching sentences first, details on request. */
function UsResult({ drug, term }: { drug: DrugInfo; term: string }) {
  const [open, setOpen] = useState(false);
  const matches = useMemo(
    () => toPoints(`${drug.sideEffects}\n${drug.warnings}`).filter((p) => p.toLowerCase().includes(term.toLowerCase())),
    [drug, term],
  );
  return (
    <Card>
      <Card.Content style={styles.stack}>
        <View>
          <Text variant="titleLarge">{drug.genericName}</Text>
          <Text variant="bodyMedium">美國品名：{drug.brandName}</Text>
        </View>
        {matches[0] && <Text variant="bodyLarge" numberOfLines={3}>「{matches[0]}」</Text>}
        <BigButton mode="outlined" icon={open ? 'chevron-up' : 'chevron-down'} onPress={() => setOpen(!open)}>
          {open ? '收合' : '查看詳情'}
        </BigButton>
        {open && (
          <>
            <Bullets title="相關內容（英文）" points={matches} translate />
            <SideEffects ingredients={[drug.genericName]} />
          </>
        )}
      </Card.Content>
    </Card>
  );
}

export function SearchScreen({ onAdd }: { onAdd: (prefill: Partial<Medicine>) => void }) {
  const { colors } = useTheme();
  const [mode, setMode] = useState<Mode>('name');
  const [term, setTerm] = useState('');
  const [color, setColor] = useState<PillColor>();
  const [shape, setShape] = useState<PillShape>();
  const [mark, setMark] = useState('');
  const [results, setResults] = useState<Results | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [selected, setSelected] = useState<TwDrug | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const latest = useRef(0);

  function reset() {
    latest.current++;
    setResults(null);
    setShown(PAGE);
    setLoading(false);
    setError('');
  }

  async function run(find: () => Promise<Results>) {
    reset();
    const request = latest.current;
    setLoading(true);
    try {
      const found = await find();
      if (request === latest.current) setResults(found);
    } catch (e) {
      if (request === latest.current) setError(e instanceof Error && e.message ? e.message : '查詢失敗。');
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }

  const taiwan = (filter: (drugs: TwDrug[]) => TwDrug[]) =>
    run(async () => {
      const data = await loadTwDrugs();
      return { kind: 'tw', drugs: filter(data.drugs), updated: data.updated };
    });

  function search(text = term) {
    const query = text.trim();
    if (!query) return;
    setTerm(query);
    if (mode === 'name') taiwan((drugs) => searchByName(drugs, query));
    else if (mode === 'symptom') taiwan((drugs) => searchBySymptom(drugs, query));
    else {
      const english = SIDE_EFFECTS[query] ?? query;
      run(async () => ({ kind: 'us', drugs: await searchDrugs('sideEffect', english), term: english }));
    }
  }

  function searchLook() {
    if (!color && !shape && !mark.trim()) return setError('請至少選擇顏色、形狀，或輸入刻字。');
    taiwan((drugs) => searchByLook(drugs, { color, shape, mark }));
  }

  const quick = mode === 'symptom' ? COMMON_SYMPTOMS : mode === 'sideEffect' ? Object.keys(SIDE_EFFECTS) : [];
  const count = results?.drugs.length ?? 0;

  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        {MODES.map((m) => (
          <ChoiceChip key={m.mode} label={m.label} selected={mode === m.mode} onPress={() => { reset(); setTerm(''); setMode(m.mode); }} />
        ))}
      </View>

      {mode === 'look' ? (
        <>
          <Text variant="titleMedium">藥丸顏色</Text>
          <View style={styles.row}>
            {(Object.keys(PILL_COLORS) as PillColor[]).map((c) => (
              <ChoiceChip key={c} label={COLOR_LABELS[c]} swatch={PILL_COLORS[c]} selected={color === c} onPress={() => { reset(); setColor(color === c ? undefined : c); }} />
            ))}
          </View>
          <Text variant="titleMedium">藥丸形狀</Text>
          <View style={styles.row}>
            {PILL_SHAPES.map((s) => (
              <ChoiceChip key={s} label={SHAPE_LABELS[s]} selected={shape === s} onPress={() => { reset(); setShape(shape === s ? undefined : s); }} />
            ))}
          </View>
          <TextInput mode="outlined" label="藥丸上的刻字（可不填）" value={mark} onChangeText={(value) => { reset(); setMark(value); }} onSubmitEditing={searchLook} />
          <BigButton icon="magnify" onPress={searchLook} disabled={loading}>搜尋外觀</BigButton>
        </>
      ) : (
        <>
          <Searchbar
            accessibilityLabel="搜尋"
            placeholder={mode === 'name' ? '例如：普拿疼' : mode === 'symptom' ? '例如：頭痛' : '例如：頭暈'}
            value={term}
            onChangeText={(value) => { reset(); setTerm(value); }}
            onSubmitEditing={() => search()}
            onIconPress={() => search()}
          />
          {quick.length > 0 && (
            <View style={styles.row}>
              {quick.map((q) => <ChoiceChip key={q} label={q} selected={term === q} onPress={() => search(q)} />)}
            </View>
          )}
          <BigButton icon="magnify" onPress={() => search()} disabled={loading}>搜尋</BigButton>
        </>
      )}

      {loading && (
        <>
          <ActivityIndicator size="large" />
          <Text variant="bodyMedium">查詢中，第一次下載藥品資料需要一點時間…</Text>
        </>
      )}
      {!!error && <Text accessibilityRole="alert" variant="titleMedium" style={{ color: colors.error }}>{error}</Text>}

      {results && (
        <Text variant="titleLarge">
          {count === 0 ? '找不到符合的結果' : results.kind === 'tw' ? `找到 ${count} 筆` : `顯示 ${count} 筆美國藥品`}
        </Text>
      )}
      {mode === 'symptom' && count > 0 && <Text variant="bodyLarge">以下藥品的適應症提到此症狀，指示藥與成藥排在前面。這不是用藥建議。</Text>}
      {mode === 'look' && count > 0 && <Text variant="bodyLarge">許多藥丸外觀相似，請勿只憑外觀判斷，請向藥師確認。</Text>}
      {results?.kind === 'tw' && results.drugs.slice(0, shown).map((drug) => <DrugCard key={drug.id} drug={drug} onPress={() => setSelected(drug)} />)}
      {results?.kind === 'us' && results.drugs.slice(0, shown).map((drug) => <UsResult key={drug.id} drug={drug} term={results.term} />)}
      {count > shown && <BigButton mode="contained-tonal" onPress={() => setShown(shown + PAGE)}>載入更多</BigButton>}

      <Text variant="bodySmall">
        資料來源：衛生福利部食品藥物管理署開放資料{results?.kind === 'tw' ? `（${results.updated} 更新）` : ''}、美國 openFDA。僅供參考，不是醫療建議；用藥或停藥前請諮詢醫師或藥師。
      </Text>

      {selected && <DrugDetail drug={selected} onClose={() => setSelected(null)} onAdd={onAdd} />}
    </View>
  );
}
