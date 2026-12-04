import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, Text, TextInput, View } from 'react-native';

import { keepPhoto } from '../lib/photos';
import { parseTime } from '../lib/schedule';
import { PILL_COLORS, PILL_SHAPES, type Medicine, type PillColor } from '../lib/types';
import { Button, Chip, styles, theme } from './ui';

export function MedicineForm({ initial, onSave, onCancel, onDelete }: {
  initial: Medicine;
  onSave: (medicine: Medicine) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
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
    <View style={{ gap: 12 }}>
      <Text style={styles.title}>{onDelete ? 'Edit medicine' : 'Add medicine'}</Text>
      <Text style={styles.body}>Name</Text>
      <TextInput accessibilityLabel="Name" style={styles.input} value={medicine.name} onChangeText={(name) => set({ name })} />
      <Text style={styles.body}>How much (e.g. 1 tablet)</Text>
      <TextInput accessibilityLabel="Dose" style={styles.input} value={medicine.dose} onChangeText={(dose) => set({ dose })} />
      <Text style={styles.body}>Times each day (e.g. 08:00, 20:00)</Text>
      <TextInput accessibilityLabel="Times" style={styles.input} value={timesText} onChangeText={setTimesText} />
      <Text style={styles.body}>Color</Text>
      <View style={styles.row}>
        {(Object.keys(PILL_COLORS) as PillColor[]).map((color) => (
          <Chip key={color} label={color} swatch={PILL_COLORS[color]} selected={medicine.color === color} onPress={() => set({ color })} />
        ))}
      </View>
      <Text style={styles.body}>Shape</Text>
      <View style={styles.row}>
        {PILL_SHAPES.map((shape) => (
          <Chip key={shape} label={shape} selected={medicine.shape === shape} onPress={() => set({ shape })} />
        ))}
      </View>
      {medicine.photoUri && <Image source={{ uri: medicine.photoUri }} style={styles.photo} />}
      <Button kind="plain" label="Take a photo" onPress={() => pickPhoto(true)} />
      <Button kind="plain" label="Choose a picture" onPress={() => pickPhoto(false)} />
      <Text style={styles.body}>Notes</Text>
      <TextInput accessibilityLabel="Notes" style={styles.input} value={medicine.notes} onChangeText={(notes) => set({ notes })} multiline />
      {!!error && <Text accessibilityRole="alert" style={[styles.body, { color: theme.danger }]}>{error}</Text>}
      <Button label="Save" onPress={save} />
      <Button kind="plain" label="Cancel" onPress={onCancel} />
      {onDelete && (
        // Two taps to delete; native alert dialogs do not work on web.
        <Button kind="danger" label={confirming ? 'Tap again to delete' : 'Delete'} onPress={confirming ? onDelete : () => setConfirming(true)} />
      )}
    </View>
  );
}
