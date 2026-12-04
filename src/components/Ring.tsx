import { View } from 'react-native';
import { Text } from 'react-native-paper';
import Svg, { Circle } from 'react-native-svg';

import { useGlide } from '../lib/useMotion';

const SIZE = 116;
const STROKE = 13;
const RADIUS = (SIZE - STROKE) / 2;
const LENGTH = 2 * Math.PI * RADIUS;

/** Circular progress with the count in the middle, drawn for a dark background. */
export function Ring({ done, total }: { done: number; total: number }) {
  const progress = useGlide(total ? done / total : 0);
  const circle = { cx: SIZE / 2, cy: SIZE / 2, r: RADIUS, strokeWidth: STROKE, fill: 'none' };
  return (
    <View accessibilityLabel={`已服用 ${done} 次，共 ${total} 次`} style={{ width: SIZE, height: SIZE }}>
      <Svg width={SIZE} height={SIZE}>
        <Circle {...circle} stroke="#ffffff" strokeOpacity={0.25} />
        {progress > 0 && (
          <Circle
            {...circle}
            stroke="#ffc148"
            strokeLinecap="round"
            strokeDasharray={`${LENGTH} ${LENGTH}`}
            strokeDashoffset={LENGTH * (1 - progress)}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        )}
      </Svg>
      <View style={{ position: 'absolute', width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="headlineSmall" style={{ color: '#fff', fontWeight: '700' }}>{done}/{total}</Text>
      </View>
    </View>
  );
}
