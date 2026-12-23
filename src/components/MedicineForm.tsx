import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SegmentedButtons, Text, TextInput, useTheme } from 'react-native-paper';

import { keepPhoto } from '../lib/photos';
import { daysFromNow, parseDate } from '../lib/daily';
import { dateKey, parseTime, splitTimes, toggleTime, WEEK_ORDER } from '../lib/schedule';
import { MEALS, PILL_SHAPES, type Medicine } from '../lib/types';
import { SHAPE_LABELS } from '../lib/zh';
import { imageUrl, pillColor, pillShape } from '../lib/twdrugs';
import { ColorPicker } from './ColorPicker';
import { DrugSuggestions } from './DrugSuggestions';
import { BigButton, ChoiceChip, PillAvatar, styles } from './ui';

const DOSES = ['半顆', '1 顆', '2 顆', '1 包'];

const QUICK_TIMES = [
  { label: '早上', time: '08:00' },
  { label: '中午', time: '12:00' },
  { label: '晚上', time: '18:00' },
  { label: '睡前', time: '21:00' },
];

type Tab = 'drug' | 'look' | 'when' | 'more';

type Repeat = 'daily' | 'weekdays' | 'interval' | 'asNeeded';

const REPEATS: { value: Repeat; label: string }[] = [
  { value: 'daily', label: '每天' },
  { value: 'weekdays', label: '指定星期' },
  { value: 'interval', label: '每隔幾天' },
  { value: 'asNeeded', label: '需要時才吃' },
];

const COURSES = [3, 7, 14];

export function MedicineForm({ initial, onSave, onCancel, onDelete, onFindDrug }: {
  initial: Medicine;
  /** Leaves the form for the search page, for someone who does not know the name. */
  onFindDrug?: () => void;
  onSave: (medicine: Medicine) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const { colors } = useTheme();
  const [medicine, setMedicine] = useState(initial);
  const [timesText, setTimesText] = useState(initial.times.join(', '));
  const [error, setError] = useState('');
  const [stockText, setStockText] = useState(initial.stock?.toString() ?? '');
  const [perDoseText, setPerDoseText] = useState(initial.perDose?.toString() ?? '1');
  const [confirming, setConfirming] = useState(false);
  const [tab, setTab] = useState<Tab>('drug');
  // Suggestions only appear once the user has typed, not for the name already saved.
  const [typed, setTyped] = useState(false);
  const [repeat, setRepeat] = useState<Repeat>(
    initial.asNeeded ? 'asNeeded' : initial.weekdays?.length ? 'weekdays' : initial.everyDays ? 'interval' : 'daily',
  );
  const [everyText, setEveryText] = useState(initial.everyDays?.toString() ?? '2');
  const [startText, setStartText] = useState(initial.startDate ?? '');
  const [endText, setEndText] = useState(initial.endDate ?? '');
  const set = (changes: Partial<Medicine>) => setMedicine((m) => ({ ...m, ...changes }));

  async function pickPhoto(fromCamera: boolean) {
    try {
      setError('');
      if (fromCamera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
        setError('拍照需要相機權限。');
        return;
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5, allowsEditing: true };
      const result = fromCamera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled) set({ photoUri: await keepPhoto(result.assets[0]) });
    } catch {
      setError('無法加入照片。');
    }
  }

  function fail(message: string, where: Tab) {
    setTab(where);
    setError(message);
  }

  function save() {
    const asNeeded = repeat === 'asNeeded';
    const entries = asNeeded ? [] : splitTimes(timesText);
    const times = entries.map(parseTime);
    if (!medicine.name.trim()) return fail('請輸入藥品名稱。', 'drug');
    if (!asNeeded && (entries.length === 0 || times.includes(null))) return fail('請以 24 小時制輸入時間，例如 08:00, 20:00。', 'when');
    if (repeat === 'weekdays' && !medicine.weekdays?.length) return fail('請選擇星期幾要吃。', 'when');
    const everyDays = Number(everyText);
    if (repeat === 'interval' && !(Number.isInteger(everyDays) && everyDays >= 2 && everyDays <= 365)) return fail('間隔天數請輸入 2 到 365。', 'when');
    const now = new Date();
    // A date already saved keeps its year; a newly typed "12/20" means the next one.
    const startDate = repeat === 'interval' ? (startText.trim() ? parseDate(startText, now) : dateKey(now)) : undefined;
    if (startDate === null) return fail('開始日期請輸入像 12/20 的格式。', 'when');
    const endDate = !asNeeded && endText.trim() ? parseDate(endText, now) : undefined;
    if (endDate === null) return fail('結束日期請輸入像 12/20 的格式。', 'when');
    if (startDate && endDate && endDate < startDate) return fail('結束日期不能早於開始日期。', 'when');
    const stock = stockText.trim() ? Number(stockText) : undefined;
    const perDose = Number(perDoseText || 1);
    if (stock !== undefined && !(stock >= 0 && stock <= 10000)) return fail('剩餘數量請輸入 0 以上的數字。', 'more');
    if (!(perDose > 0 && perDose <= 100)) return fail('每次用量請輸入大於 0 的數字。', 'more');
    onSave({
      ...medicine,
      name: medicine.name.trim(),
      times: [...new Set(times as string[])].sort(),
      weekdays: repeat === 'weekdays' ? medicine.weekdays : undefined,
      everyDays: repeat === 'interval' ? everyDays : undefined,
      startDate,
      endDate,
      asNeeded: asNeeded || undefined,
      stock,
      perDose,
    });
  }

  function toggleWeekday(day: number) {
    const days = medicine.weekdays ?? [];
    set({ weekdays: days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort() });
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.stack, { padding: 16, paddingTop: 8, width: '100%', maxWidth: 640, alignSelf: 'center' }]}>
        <SegmentedButtons
          value={tab}
          onValueChange={(value) => setTab(value as Tab)}
          buttons={[{ value: 'drug', label: '藥品' }, { value: 'look', label: '外觀' }, { value: 'when', label: '時間' }, { value: 'more', label: '更多' }]}
        />
        {tab === 'drug' && (
          <>
      <TextInput
        mode="outlined"
        label="藥品名稱（打字會自動查詢）"
        value={medicine.name}
        onChangeText={(name) => { set({ name }); setTyped(true); }}
      />
      {typed && (
        <DrugSuggestions
          term={medicine.name}
          onPick={(drug) => {
            setTyped(false);
            set({
              name: drug.zh || drug.en || medicine.name,
              color: pillColor(drug),
              shape: pillShape(drug),
              photoUri: imageUrl(drug),
              notes: medicine.notes || drug.use || '',
            });
          }}
        />
      )}
      {onFindDrug && <BigButton mode="contained-tonal" icon="magnify" onPress={onFindDrug}>不知道藥名？用症狀或外觀找</BigButton>}
      <Text variant="titleMedium">每次吃多少？</Text>
      <View style={styles.row}>
        {DOSES.map((dose) => (
          <ChoiceChip key={dose} label={dose} selected={medicine.dose === dose} onPress={() => set({ dose })} />
        ))}
      </View>
      <TextInput mode="outlined" label="劑量（例如：1 顆）" value={medicine.dose} onChangeText={(dose) => set({ dose })} />
      <Text variant="titleMedium">飯前還是飯後？</Text>
      <View style={styles.row}>
        {MEALS.map((meal) => (
          <ChoiceChip key={meal} label={meal} selected={medicine.meal === meal} onPress={() => set({ meal: medicine.meal === meal ? undefined : meal })} />
        ))}
      </View>
          </>
        )}
        {tab === 'look' && (
          <>
      <Text variant="titleMedium">顏色</Text>
      <ColorPicker selected={medicine.color} onSelect={(color) => set({ color })} />
      <Text variant="titleMedium">形狀</Text>
      <View style={styles.row}>
        {PILL_SHAPES.map((shape) => (
          <ChoiceChip key={shape} label={SHAPE_LABELS[shape]} selected={medicine.shape === shape} onPress={() => set({ shape })} />
        ))}
      </View>
      <View style={styles.center}>
        <PillAvatar medicine={medicine} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <BigButton mode="outlined" icon="camera" style={{ flex: 1 }} onPress={() => pickPhoto(true)}>拍照</BigButton>
        <BigButton mode="outlined" icon="image" style={{ flex: 1 }} onPress={() => pickPhoto(false)}>選擇相片</BigButton>
      </View>
          </>
        )}
        {tab === 'when' && (
          <>
      <Text variant="titleMedium">哪幾天要吃？</Text>
      <View style={styles.row}>
        {REPEATS.map(({ value, label }) => (
          <ChoiceChip key={value} label={label} selected={repeat === value} onPress={() => setRepeat(value)} />
        ))}
      </View>
      {repeat === 'weekdays' && (
        <View style={styles.row}>
          {WEEK_ORDER.map((day) => (
            <ChoiceChip key={day} label={`週${'日一二三四五六'[day]}`} selected={!!medicine.weekdays?.includes(day)} onPress={() => toggleWeekday(day)} />
          ))}
        </View>
      )}
      {repeat === 'interval' && (
        <>
          <TextInput mode="outlined" label="每幾天吃一次（2 就是隔天）" keyboardType="number-pad" value={everyText} onChangeText={setEveryText} />
          <TextInput mode="outlined" label="從哪天開始（不填就是今天）" value={startText} onChangeText={setStartText} />
        </>
      )}
      {repeat === 'asNeeded' ? (
        <Text variant="bodyLarge">例如止痛藥：不會定時提醒，吃的時候在首頁按一下記錄。</Text>
      ) : (
        <>
          <Text variant="titleMedium">什麼時候吃？（可複選）</Text>
          <View style={styles.row}>
            {QUICK_TIMES.map(({ label, time }) => (
              <ChoiceChip
                key={time}
                label={`${label} ${time}`}
                selected={splitTimes(timesText).map(parseTime).includes(time)}
                onPress={() => setTimesText((text) => toggleTime(text, time))}
              />
            ))}
          </View>
          <TextInput mode="outlined" label="服用時間（例如：08:00, 20:00）" value={timesText} onChangeText={setTimesText} />
        </>
      )}
          </>
        )}
        {tab === 'more' && (
          <>
            {repeat !== 'asNeeded' && (
              <>
          <Text variant="titleMedium">要吃到什麼時候？</Text>
          <View style={styles.row}>
            <ChoiceChip label="一直吃" selected={!endText.trim()} onPress={() => setEndText('')} />
            {COURSES.map((days) => {
              const last = daysFromNow(new Date(), days - 1);
              return <ChoiceChip key={days} label={`今天起 ${days} 天`} selected={endText === last} onPress={() => setEndText(last)} />;
            })}
          </View>
          <TextInput mode="outlined" label="最後一天（可不填，例如 12/20）" value={endText} onChangeText={setEndText} />
              </>
            )}
      <Text variant="titleMedium">剩幾顆？（填了會提醒您領藥）</Text>
      <TextInput mode="outlined" label="目前剩餘數量（可不填）" keyboardType="decimal-pad" value={stockText} onChangeText={setStockText} />
      <TextInput mode="outlined" label="每次用掉幾顆" keyboardType="decimal-pad" value={perDoseText} onChangeText={setPerDoseText} />
      <TextInput mode="outlined" label="備註" value={medicine.notes} onChangeText={(notes) => set({ notes })} multiline />
      {onDelete && (
        // Two taps to delete; native alert dialogs do not work on web.
        <BigButton mode={confirming ? 'contained' : 'text'} buttonColor={confirming ? colors.error : undefined} textColor={confirming ? colors.onError : colors.error} icon="delete" onPress={confirming ? onDelete : () => setConfirming(true)}>
          {confirming ? '再按一次即刪除' : '刪除'}
        </BigButton>
      )}
          </>
        )}
      </ScrollView>
      <View style={{ padding: 16, paddingTop: 10, gap: 8, borderTopWidth: 1, borderColor: colors.outlineVariant, backgroundColor: colors.surface }}>
        {!!error && <Text accessibilityRole="alert" variant="titleMedium" style={{ color: colors.error }}>{error}</Text>}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <BigButton mode="outlined" style={{ flex: 1 }} onPress={onCancel}>取消</BigButton>
          <BigButton icon="content-save" style={{ flex: 2 }} onPress={save}>儲存</BigButton>
        </View>
      </View>
    </View>
  );
}
