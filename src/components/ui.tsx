import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Button, Chip, Text, useTheme } from 'react-native-paper';

import { photoSource } from '../lib/photos';
import { PILL_COLORS, type Medicine, type PillColor } from '../lib/types';
import { COLOR_LABELS, SHAPE_LABELS } from '../lib/zh';
import { PillIcon } from './PillIcon';

const LIGHT: PillColor[] = ['White', 'Yellow', 'Orange', 'Pink', 'Gray', 'Other'];

export const isLight = (color: PillColor) => LIGHT.includes(color);

/** A Material button sized for easy tapping. */
export function BigButton(props: ComponentProps<typeof Button>) {
  const { fontSize, lineHeight } = useTheme().fonts.bodyLarge; // follows the text size setting
  return <Button mode="contained" {...props} contentStyle={styles.buttonContent} labelStyle={{ fontSize, lineHeight }} />;
}

export function ChoiceChip({ label, selected, swatch, onPress }: {
  label: string;
  selected: boolean;
  swatch?: string;
  onPress: () => void;
}) {
  return (
    <Chip
      mode={selected ? 'flat' : 'outlined'}
      selected={selected}
      onPress={onPress}
      style={styles.chip}
      icon={swatch ? () => <View style={[styles.swatch, { backgroundColor: swatch }]} /> : undefined}
    >
      {selected && swatch ? `✓ ${label}` : label}
    </Chip>
  );
}

/** The pill's photo, or a drawing in its shape and color. */
export function PillAvatar({ medicine }: { medicine: Medicine }) {
  if (medicine.photoUri) {
    return <Image accessibilityLabel={`${medicine.name}的照片`} source={{ uri: photoSource(medicine.photoUri) }} style={styles.avatar} />;
  }
  return <PillIcon color={medicine.color} shape={medicine.shape} />;
}

export function PillSummary({ medicine, title }: { medicine: Medicine; title: string }) {
  return (
    <View style={styles.summary}>
      <PillAvatar medicine={medicine} />
      <View style={{ flex: 1 }}>
        <Text variant="titleLarge">{title}</Text>
        {!!(medicine.dose || medicine.meal) && <Text variant="bodyLarge">{[medicine.dose, medicine.meal].filter(Boolean).join(' · ')}</Text>}
        <Text variant="bodyMedium">{COLOR_LABELS[medicine.color]} · {SHAPE_LABELS[medicine.shape]}</Text>
      </View>
    </View>
  );
}

export const styles = StyleSheet.create({
  stack: { gap: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  center: { alignItems: 'center', justifyContent: 'center' },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: { width: 72, height: 72, borderRadius: 36, borderWidth: 1, borderColor: '#777' },
  swatch: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: '#555' },
  chip: { minHeight: 44, justifyContent: 'center' },
  buttonContent: { minHeight: 56 },
});
