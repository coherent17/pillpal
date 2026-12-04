import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { PILL_COLORS, type PillColor, type PillShape } from '../lib/types';

/** A drawing of the pill in its own shape and color, so it can be recognised at a glance. */
export function PillIcon({ color, shape, size = 72 }: { color: PillColor; shape: PillShape; size?: number }) {
  const fill = PILL_COLORS[color];
  const unit = size / 72;
  const body = { backgroundColor: fill, borderWidth: 2, borderColor: '#33474780', overflow: 'hidden' as const };

  return (
    <View style={[local.holder, { width: size, height: size, borderRadius: size / 2 }]}>
      {shape === 'Round' && (
        <View style={[body, local.center, { width: 46 * unit, height: 46 * unit, borderRadius: 23 * unit }]}>
          <View style={[local.score, { width: 28 * unit }]} />
        </View>
      )}
      {shape === 'Oval' && (
        <View style={[body, local.center, { width: 56 * unit, height: 34 * unit, borderRadius: 17 * unit, transform: [{ rotate: '-30deg' }] }]}>
          <View style={[local.score, { width: 2, height: 20 * unit }]} />
        </View>
      )}
      {shape === 'Capsule' && (
        <View style={[body, { width: 58 * unit, height: 28 * unit, borderRadius: 14 * unit, flexDirection: 'row', transform: [{ rotate: '-45deg' }] }]}>
          <View style={{ flex: 1 }} />
          <View style={{ flex: 1, backgroundColor: '#ffffffb0', borderLeftWidth: 2, borderColor: '#33474780' }} />
        </View>
      )}
      {shape === 'Square' && (
        <View style={[body, local.center, { width: 42 * unit, height: 42 * unit, borderRadius: 10 * unit, transform: [{ rotate: '12deg' }] }]}>
          <View style={[local.score, { width: 26 * unit }]} />
        </View>
      )}
      {shape === 'Other' && (
        <View style={[body, local.center, { width: 48 * unit, height: 48 * unit, borderRadius: 16 * unit }]}>
          <MaterialCommunityIcons name="pill" size={30 * unit} color="#233" />
        </View>
      )}
    </View>
  );
}

const local = StyleSheet.create({
  // A mid-toned background keeps white pills visible.
  holder: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#d5e3e2' },
  center: { alignItems: 'center', justifyContent: 'center' },
  score: { height: 2, backgroundColor: '#33474755' },
});
