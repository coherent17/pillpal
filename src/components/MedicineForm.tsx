import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { View } from 'react-native';
import { Text, TextInput, useTheme } from 'react-native-paper';

import { keepPhoto } from '../lib/photos';
import { parseTime, splitTimes, toggleTime } from '../lib/schedule';
import { PILL_COLORS, PILL_SHAPES, type Medicine, type PillColor } from '../lib/types';
import { COLOR_LABELS, SHAPE_LABELS } from '../lib/zh';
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
    onSave({ ...medicine, name: medicine.name.trim(), times: [...new Set(times as string[])].sort() });
  }

  return (
    <View style={styles.stack}>
      <TextInput mode="outlined" label="藥品名稱" value={medicine.name} onChangeText={(name) => set({ name })} />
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
      <Text variant="titleMedium">顏色</Text>
      <View style={styles.row}>
        {(Object.keys(PILL_COLORS) as PillColor[]).map((color) => (
          <ChoiceChip key={color} label={COLOR_LABELS[color]} swatch={PILL_COLORS[color]} selected={medicine.color === color} onPress={() => set({ color })} />
        ))}
      </View>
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
