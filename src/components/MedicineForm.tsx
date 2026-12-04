import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { View } from 'react-native';
import { Text, TextInput, useTheme } from 'react-native-paper';

import { keepPhoto } from '../lib/photos';
import { parseTime, splitTimes, toggleTime } from '../lib/schedule';
import { MEALS, PILL_SHAPES, type Medicine } from '../lib/types';
import { SHAPE_LABELS } from '../lib/zh';
import { ColorPicker } from './ColorPicker';
import { BigButton, ChoiceChip, PillAvatar, styles } from './ui';

const DOSES = ['半顆', '1 顆', '2 顆', '1 包'];

const QUICK_TIMES = [
  { label: '早上', time: '08:00' },
  { label: '中午', time: '12:00' },
  { label: '晚上', time: '18:00' },
  { label: '睡前', time: '21:00' },
];

export function MedicineForm({ initial, onSave, onCancel, onDelete }: {
  initial: Medicine;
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

  function save() {
    const entries = splitTimes(timesText);
    const times = entries.map(parseTime);
    if (!medicine.name.trim()) return setError('請輸入藥品名稱。');
    if (entries.length === 0 || times.includes(null)) return setError('請以 24 小時制輸入時間，例如 08:00, 20:00。');
    const stock = stockText.trim() ? Number(stockText) : undefined;
    const perDose = Number(perDoseText || 1);
    if (stock !== undefined && !(stock >= 0 && stock <= 10000)) return setError('剩餘數量請輸入 0 以上的數字。');
    if (!(perDose > 0 && perDose <= 100)) return setError('每次用量請輸入大於 0 的數字。');
    onSave({ ...medicine, name: medicine.name.trim(), times: [...new Set(times as string[])].sort(), stock, perDose });
  }

  return (
    <View style={styles.stack}>
      <TextInput mode="outlined" label="藥品名稱" value={medicine.name} onChangeText={(name) => set({ name })} />
      <Text variant="titleMedium">每次吃多少？</Text>
      <View style={styles.row}>
        {DOSES.map((dose) => (
          <ChoiceChip key={dose} label={dose} selected={medicine.dose === dose} onPress={() => set({ dose })} />
        ))}
      </View>
      <TextInput mode="outlined" label="劑量（例如：1 顆）" value={medicine.dose} onChangeText={(dose) => set({ dose })} />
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
      <TextInput mode="outlined" label="每天服用時間（例如：08:00, 20:00）" value={timesText} onChangeText={setTimesText} />
      <Text variant="titleMedium">飯前還是飯後？</Text>
      <View style={styles.row}>
        {MEALS.map((meal) => (
          <ChoiceChip key={meal} label={meal} selected={medicine.meal === meal} onPress={() => set({ meal: medicine.meal === meal ? undefined : meal })} />
        ))}
      </View>
      <Text variant="titleMedium">剩幾顆？（填了會提醒您領藥）</Text>
      <TextInput mode="outlined" label="目前剩餘數量（可不填）" keyboardType="decimal-pad" value={stockText} onChangeText={setStockText} />
      <TextInput mode="outlined" label="每次用掉幾顆" keyboardType="decimal-pad" value={perDoseText} onChangeText={setPerDoseText} />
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
      <BigButton mode="outlined" icon="camera" onPress={() => pickPhoto(true)}>拍照</BigButton>
      <BigButton mode="outlined" icon="image" onPress={() => pickPhoto(false)}>選擇相片</BigButton>
      <TextInput mode="outlined" label="備註" value={medicine.notes} onChangeText={(notes) => set({ notes })} multiline />
      {!!error && <Text accessibilityRole="alert" variant="titleMedium" style={{ color: colors.error }}>{error}</Text>}
      <BigButton icon="content-save" onPress={save}>儲存</BigButton>
      <BigButton mode="text" onPress={onCancel}>取消</BigButton>
      {onDelete && (
        // Two taps to delete; native alert dialogs do not work on web.
        <BigButton mode={confirming ? 'contained' : 'text'} buttonColor={confirming ? colors.error : undefined} textColor={confirming ? colors.onError : colors.error} icon="delete" onPress={confirming ? onDelete : () => setConfirming(true)}>
          {confirming ? '再按一次即刪除' : '刪除'}
        </BigButton>
      )}
    </View>
  );
}
