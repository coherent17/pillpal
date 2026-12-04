import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PILL_COLORS, type Medicine } from '../lib/types';

export const theme = {
  background: '#f6f4ef',
  card: '#ffffff',
  text: '#1b1b1b',
  muted: '#4f4f4f',
  primary: '#0b57a4',
  danger: '#a31515',
  success: '#1e6b34',
};

export function Button({ label, onPress, kind = 'primary', disabled }: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'plain' | 'danger';
  disabled?: boolean;
}) {
  const color = kind === 'danger' ? theme.danger : theme.primary;
  const filled = kind !== 'plain';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, { borderColor: color, backgroundColor: filled ? color : theme.card, opacity: disabled ? 0.5 : 1 }]}
    >
      <Text style={[styles.buttonText, { color: filled ? '#fff' : color }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, swatch, onPress }: {
  label: string;
  selected: boolean;
  swatch?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      {swatch && <View style={[styles.swatch, { backgroundColor: swatch }]} />}
      <Text style={[styles.chipText, selected && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function PillLabel({ medicine }: { medicine: Medicine }) {
  return (
    <View style={styles.row}>
      <View style={[styles.swatch, { backgroundColor: PILL_COLORS[medicine.color] }]} />
      <Text style={styles.body}>{medicine.color} · {medicine.shape}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: { padding: 16, gap: 12 },
  title: { fontSize: 30, fontWeight: '700', color: theme.text },
  heading: { fontSize: 24, fontWeight: '700', color: theme.text },
  body: { fontSize: 20, color: theme.muted },
  card: { backgroundColor: theme.card, borderRadius: 16, padding: 16, gap: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  button: { minHeight: 56, borderRadius: 12, borderWidth: 2, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 20, fontWeight: '700' },
  chip: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: 24, borderWidth: 2, borderColor: theme.primary, backgroundColor: theme.card },
  chipSelected: { backgroundColor: theme.primary },
  chipText: { fontSize: 18, color: theme.text },
  swatch: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: '#555' },
  input: { minHeight: 56, fontSize: 20, borderWidth: 2, borderColor: '#888', borderRadius: 12, paddingHorizontal: 14, backgroundColor: theme.card, color: theme.text },
  photo: { width: 96, height: 96, borderRadius: 12 },
});
