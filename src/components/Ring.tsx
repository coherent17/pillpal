import { View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import Svg, { Circle } from 'react-native-svg';

const STROKE = 10;

/** Circular progress with the count in the middle. */
export function Ring({ done, total, size = 96 }: { done: number; total: number; size?: number }) {
  const { colors } = useTheme();
  const radius = (size - STROKE) / 2;
  const length = 2 * Math.PI * radius;
  const progress = total ? done / total : 0;
  const circle = { cx: size / 2, cy: size / 2, r: radius, strokeWidth: STROKE, fill: 'none' };
  return (
    <View accessibilityLabel={`已服用 ${done} 次，共 ${total} 次`} style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle {...circle} stroke={colors.surfaceVariant} />
        {progress > 0 && (
          <Circle
            {...circle}
            stroke={progress >= 1 ? '#1e6b34' : colors.primary}
            strokeLinecap="round"
            strokeDasharray={`${length} ${length}`}
            strokeDashoffset={length * (1 - progress)}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      <View style={{ position: 'absolute', width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="titleLarge" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>{done}/{total}</Text>
      </View>
    </View>
  );
}
