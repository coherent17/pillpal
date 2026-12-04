import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { PILL_COLORS, type PillColor } from '../lib/types';
import { COLOR_LABELS } from '../lib/zh';
import { isLight } from './ui';

/** A compact grid of large color dots. The selected one shows a check mark. */
export function ColorPicker({ selected, onSelect }: { selected?: PillColor; onSelect: (color: PillColor) => void }) {
  const { colors } = useTheme();
  return (
    <View style={local.grid}>
      {(Object.keys(PILL_COLORS) as PillColor[]).map((color) => {
        const active = selected === color;
        return (
          <Pressable
            key={color}
            accessibilityRole="button"
            accessibilityLabel={COLOR_LABELS[color]}
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(color)}
            style={({ pressed }) => [local.item, active && { backgroundColor: colors.primaryContainer }, pressed && { opacity: 0.6 }]}
          >
            <View style={[local.dot, { backgroundColor: PILL_COLORS[color] }, active && { borderWidth: 3, borderColor: colors.primary }]}>
              {active && <MaterialCommunityIcons name="check-bold" size={24} color={isLight(color) ? '#111' : '#fff'} />}
            </View>
            <Text variant="labelMedium" numberOfLines={1}>{COLOR_LABELS[color]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const local = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  item: { width: 55, alignItems: 'center', gap: 4, paddingVertical: 6, borderRadius: 12 },
  dot: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: '#777', alignItems: 'center', justifyContent: 'center' },
});
