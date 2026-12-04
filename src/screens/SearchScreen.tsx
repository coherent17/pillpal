import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { ActivityIndicator, Card, Searchbar, Text, TextInput, useTheme } from 'react-native-paper';

import { Bullets } from '../components/Bullets';
import { ColorPicker } from '../components/ColorPicker';
import { EmptyState } from '../components/EmptyState';
import { FadeIn } from '../components/FadeIn';
import { PressableScale } from '../components/PressableScale';
import { DrugCard } from '../components/DrugCard';
import { DrugDetail } from '../components/DrugDetail';
import { SideEffects } from '../components/SideEffects';
import { BigButton, ChoiceChip, styles } from '../components/ui';
import { tapFeedback } from '../lib/haptics';
import { searchDrugs, toPoints, type DrugInfo } from '../lib/openfda';
import { loadTwDrugs } from '../lib/twdata';
import { searchByLook, searchByName, searchBySymptom, type TwData, type TwDrug } from '../lib/twdrugs';
import { PILL_SHAPES, type Medicine, type PillColor, type PillShape } from '../lib/types';
import { COMMON_SYMPTOMS, EMOJI, SHAPE_LABELS, SIDE_EFFECTS } from '../lib/zh';

const MODES = [
  { mode: 'name', label: '藥名', icon: 'pill', tint: '#00696b' },
  { mode: 'symptom', label: '症狀', icon: 'emoticon-sick-outline', tint: '#a34a0f' },
  { mode: 'look', label: '外觀', icon: 'palette-outline', tint: '#6a3fa0' },
  { mode: 'sideEffect', label: '副作用', icon: 'alert-circle-outline', tint: '#a8324a' },
] as const;

type Mode = (typeof MODES)[number]['mode'];

// Pill photos are large files, so only a few are shown at a time.
const PAGE = 6;

/** Waits for a pause in typing before searching. */
function useDebounced(value: string, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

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
  const [data, setData] = useState<TwData | null>(null);
  const [dataError, setDataError] = useState('');
  const [us, setUs] = useState<{ drugs: DrugInfo[]; term: string } | null>(null);
  const [usLoading, setUsLoading] = useState(false);
  const [usError, setUsError] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [selected, setSelected] = useState<TwDrug | null>(null);
  const latest = useRef(0);
  const query = useDebounced(term).trim();
  const imprint = useDebounced(mark).trim();

  function prepare() {
    setDataError('');
    loadTwDrugs().then(setData).catch((e: Error) => setDataError(e.message));
  }

  // Start loading as soon as the page opens, so results are ready when typing ends.
  useEffect(prepare, []);

  // Taiwan results update by themselves; null means there is nothing to search for yet.
  const taiwan = useMemo(() => {
    if (!data || mode === 'sideEffect') return null;
    if (mode === 'look') return color || shape || imprint ? searchByLook(data.drugs, { color, shape, mark: imprint }) : null;
    // A single English letter matches almost everything.
    if (!query || /^[a-z0-9]$/i.test(query)) return null;
    return mode === 'name' ? searchByName(data.drugs, query) : searchBySymptom(data.drugs, query);
  }, [data, mode, query, color, shape, imprint]);

  function clearUs() {
    latest.current++;
    setUs(null);
    setUsLoading(false);
    setUsError('');
  }

  function type(value: string) {
    clearUs();
    setShown(PAGE);
    setTerm(value);
  }

  async function searchSideEffect(text: string) {
    const typed = text.trim();
    if (!typed) return;
    type(typed);
    const request = latest.current;
    const english = SIDE_EFFECTS[typed] ?? typed;
    setUsLoading(true);
    try {
      const drugs = await searchDrugs('sideEffect', english);
      if (request === latest.current) setUs({ drugs, term: english });
    } catch (e) {
      if (request === latest.current) setUsError(e instanceof Error && e.message ? e.message : '查詢失敗。');
    } finally {
      if (request === latest.current) setUsLoading(false);
    }
  }

  const submit = () => {
    if (mode === 'sideEffect') searchSideEffect(term);
  };
  const pick = (value: string) => (mode === 'sideEffect' ? searchSideEffect(value) : type(value));

  function add(prefill: Partial<Medicine>) {
    setSelected(null); // this page stays mounted, so close the detail view first
    onAdd(prefill);
  }

  const quick = mode === 'symptom' ? COMMON_SYMPTOMS : mode === 'sideEffect' ? Object.keys(SIDE_EFFECTS) : [];
  const results: unknown[] | null = mode === 'sideEffect' ? (us?.drugs ?? null) : taiwan;
  const count = results?.length ?? 0;
  const loading = mode === 'sideEffect' ? usLoading : !data && !dataError;
  const error = mode === 'sideEffect' ? usError : dataError;

  return (
    <View style={styles.stack}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {MODES.map((m) => {
          const active = mode === m.mode;
          const ink = active ? '#ffffff' : m.tint;
          return (
            <PressableScale
              key={m.mode}
              containerStyle={{ flex: 1 }}
              accessibilityState={{ selected: active }}
              onPress={() => { tapFeedback(); type(''); setMode(m.mode); }}
              style={[
                { alignItems: 'center', gap: 4, paddingVertical: 14, borderRadius: 20, borderWidth: 2, borderColor: m.tint },
                { backgroundColor: active ? m.tint : '#ffffff' },
              ]}
            >
              <MaterialCommunityIcons name={m.icon} size={32} color={ink} />
              <Text variant="titleMedium" style={{ color: ink }}>{m.label}</Text>
            </PressableScale>
          );
        })}
      </View>

      {mode === 'look' ? (
        <>
          <Text variant="titleMedium">藥丸顏色</Text>
          <ColorPicker selected={color} onSelect={(c) => { setShown(PAGE); setColor(color === c ? undefined : c); }} />
          <Text variant="titleMedium">藥丸形狀</Text>
          <View style={styles.row}>
            {PILL_SHAPES.map((s) => (
              <ChoiceChip key={s} label={SHAPE_LABELS[s]} selected={shape === s} onPress={() => { setShown(PAGE); setShape(shape === s ? undefined : s); }} />
            ))}
          </View>
          <TextInput mode="outlined" label="藥丸上的刻字（可不填）" value={mark} onChangeText={(value) => { setShown(PAGE); setMark(value); }} />
          {(color || shape || mark) ? (
            <BigButton mode="text" icon="close" onPress={() => { setColor(undefined); setShape(undefined); setMark(''); }}>清除條件</BigButton>
          ) : (
            <Text variant="bodyLarge">點選顏色或形狀，結果會自動出現。</Text>
          )}
        </>
      ) : (
        <>
          <Searchbar
            accessibilityLabel="搜尋"
            placeholder={mode === 'name' ? '例如：普拿疼' : mode === 'symptom' ? '例如：頭痛' : '例如：頭暈'}
            value={term}
            onChangeText={type}
            onSubmitEditing={submit}
            onIconPress={submit}
          />
          {quick.length > 0 && (
            <View style={styles.row}>
              {quick.map((q) => <ChoiceChip key={q} label={EMOJI[q] ? `${EMOJI[q]} ${q}` : q} selected={term === q} onPress={() => pick(q)} />)}
            </View>
          )}
          {mode === 'sideEffect' && <BigButton icon="magnify" onPress={submit} disabled={usLoading}>搜尋</BigButton>}
        </>
      )}

      {loading && (
        <>
          <ActivityIndicator size="large" />
          <Text variant="bodyMedium">{mode === 'sideEffect' ? '查詢中…' : '正在準備藥品資料，第一次需要一點時間…'}</Text>
        </>
      )}
      {!!error && <Text accessibilityRole="alert" variant="titleMedium" style={{ color: colors.error }}>{error}</Text>}
      {mode !== 'sideEffect' && !!dataError && <BigButton icon="refresh" onPress={prepare}>重新下載</BigButton>}

      {results && (
        <Text variant="titleLarge">
          {count === 0 ? '找不到符合的結果' : mode === 'sideEffect' ? `顯示 ${count} 筆美國藥品` : `找到 ${count} 筆`}
        </Text>
      )}
      {mode === 'symptom' && count > 0 && <Text variant="bodyLarge">以下藥品的適應症提到此症狀，指示藥與成藥排在前面。這不是用藥建議。</Text>}
      {mode === 'look' && count > 0 && <Text variant="bodyLarge">許多藥丸外觀相似，請勿只憑外觀判斷，請向藥師確認。</Text>}
      {taiwan?.slice(0, shown).map((drug, index) => (
        <FadeIn key={drug.id} delay={(index % PAGE) * 50}>
          <DrugCard drug={drug} onPress={() => setSelected(drug)} />
        </FadeIn>
      ))}
      {mode === 'name' && !term && !loading && !error && (
        <EmptyState icon="magnify" title="想查什麼藥？" message="輸入中文、英文藥名或成分，結果會自動出現。" />
      )}
      {mode === 'sideEffect' && us?.drugs.slice(0, shown).map((drug) => <UsResult key={drug.id} drug={drug} term={us.term} />)}
      {count > shown && <BigButton mode="contained-tonal" onPress={() => setShown(shown + PAGE)}>載入更多</BigButton>}

      <Text variant="bodySmall">
        資料來源：衛生福利部食品藥物管理署開放資料{data ? `（${data.updated} 更新）` : ''}、美國 openFDA。僅供參考，不是醫療建議；用藥或停藥前請諮詢醫師或藥師。
      </Text>

      {selected && <DrugDetail drug={selected} onClose={() => setSelected(null)} onAdd={add} />}
    </View>
  );
}
