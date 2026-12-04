import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { View } from 'react-native';
import { Text, TextInput, useTheme } from 'react-native-paper';

import { keepPhoto } from '../lib/photos';
import { parseTime } from '../lib/schedule';
import { PILL_COLORS, PILL_SHAPES, type Medicine, type PillColor } from '../lib/types';
import { BigButton, ChoiceChip, PillAvatar, styles } from './ui';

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
        setError('Camera permission is needed to take a photo.');
        return;
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5, allowsEditing: true };
      const result = fromCamera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled) set({ photoUri: await keepPhoto(result.assets[0]) });
    } catch {
      setError('Could not add the photo.');
    }
  }

  function save() {
    const entries = timesText.split(/[,，\s]+/).filter(Boolean);
    const times = entries.map(parseTime);
    if (!medicine.name.trim()) return setError('Please enter the medicine name.');
    if (entries.length === 0 || times.includes(null)) return setError('Enter times like 08:00, 20:00 (24-hour clock).');
    onSave({ ...medicine, name: medicine.name.trim(), times: [...new Set(times as string[])].sort() });
  }

  return (
    <View style={styles.stack}>
      <TextInput mode="outlined" label="Medicine name" value={medicine.name} onChangeText={(name) => set({ name })} />
      <TextInput mode="outlined" label="How much (e.g. 1 tablet)" value={medicine.dose} onChangeText={(dose) => set({ dose })} />
      <TextInput mode="outlined" label="Times each day (e.g. 08:00, 20:00)" value={timesText} onChangeText={setTimesText} />
      <Text variant="titleMedium">Color</Text>
      <View style={styles.row}>
        {(Object.keys(PILL_COLORS) as PillColor[]).map((color) => (
          <ChoiceChip key={color} label={color} swatch={PILL_COLORS[color]} selected={medicine.color === color} onPress={() => set({ color })} />
        ))}
      </View>
      <Text variant="titleMedium">Shape</Text>
      <View style={styles.row}>
        {PILL_SHAPES.map((shape) => (
          <ChoiceChip key={shape} label={shape} selected={medicine.shape === shape} onPress={() => set({ shape })} />
        ))}
      </View>
      <View style={styles.center}>
        <PillAvatar medicine={medicine} />
      </View>
      <BigButton mode="outlined" icon="camera" onPress={() => pickPhoto(true)}>Take a photo</BigButton>
      <BigButton mode="outlined" icon="image" onPress={() => pickPhoto(false)}>Choose a picture</BigButton>
      <TextInput mode="outlined" label="Notes" value={medicine.notes} onChangeText={(notes) => set({ notes })} multiline />
      {!!error && <Text accessibilityRole="alert" variant="titleMedium" style={{ color: colors.error }}>{error}</Text>}
      <BigButton icon="content-save" onPress={save}>Save</BigButton>
      <BigButton mode="text" onPress={onCancel}>Cancel</BigButton>
      {onDelete && (
        // Two taps to delete; native alert dialogs do not work on web.
        <BigButton mode={confirming ? 'contained' : 'text'} buttonColor={confirming ? colors.error : undefined} textColor={confirming ? colors.onError : colors.error} icon="delete" onPress={confirming ? onDelete : () => setConfirming(true)}>
          {confirming ? 'Tap again to delete' : 'Delete'}
        </BigButton>
      )}
    </View>
  );
}
