import { View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import Svg, { Circle, Polyline } from 'react-native-svg';

import type { Measurement } from '../lib/health';

const WIDTH = 300;
const HEIGHT = 130;
const PAD = 10;

/** The latest readings, oldest on the left. Blood pressure shows both numbers. */
export function TrendChart({ records }: { records: Measurement[] }) {
  const { colors } = useTheme();
  const recent = [...records].sort((a, b) => a.at.localeCompare(b.at)).slice(-10);
  if (recent.length < 2) return <Text variant="bodyLarge">記錄兩次以上就會顯示趨勢圖。</Text>;

  const series = [recent.map((m) => m.value)];
  if (recent[0].kind === 'bp') series.push(recent.map((m) => m.value2 ?? 0));
  const all = series.flat();
  const low = Math.min(...all);
  const span = Math.max(...all) - low || 1;
  const x = (i: number) => PAD + (i * (WIDTH - 2 * PAD)) / (recent.length - 1);
  const y = (v: number) => HEIGHT - PAD - ((v - low) / span) * (HEIGHT - 2 * PAD);
  const day = (m: Measurement) => new Date(m.at).toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' });

  return (
    <View accessibilityLabel={`最近 ${recent.length} 次紀錄的趨勢圖`}>
      <Svg width="100%" height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        {series.map((values, s) => {
          const color = s === 0 ? colors.primary : '#c77700';
          return [
            <Polyline key={`line-${s}`} points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={color} strokeWidth={3} />,
            ...values.map((v, i) => <Circle key={`${s}-${i}`} cx={x(i)} cy={y(v)} r={4} fill={color} />),
          ];
        })}
      </Svg>
      <Text variant="bodyMedium">
        {day(recent[0])} 到 {day(recent[recent.length - 1])}，最低 {low}，最高 {Math.max(...all)}
        {series.length > 1 ? '（綠線高壓、橘線低壓）' : ''}
      </Text>
    </View>
  );
}
