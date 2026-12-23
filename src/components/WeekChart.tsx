import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { formatDay, weekHistory } from '../lib/schedule';
import { streak } from '../lib/streak';
import type { DoseLog } from '../lib/types';
import { Card } from './Card';
import { styles } from './ui';

/** Doses taken on each of the last seven days; tap a bar for that day. */
export function WeekChart({ log, now }: { log: DoseLog; now: Date }) {
  const { colors } = useTheme();
  const days = weekHistory(log, now);
  const [picked, setPicked] = useState<string>();
  const day = days.find((d) => d.key === picked) ?? days[days.length - 1];
  const most = Math.max(1, ...days.map((d) => d.taken));

  return (
    <Card>
      <Card.Content style={styles.stack}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text variant="titleMedium" style={{ fontWeight: '700' }}>最近 7 天</Text>
          {streak(log, now) > 0 && <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>連續 {streak(log, now)} 天</Text>}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 104 }}>
          {days.map((d) => (
            <Pressable
              key={d.key}
              accessibilityRole="button"
              accessibilityLabel={`${formatDay(d.date)}，吃了 ${d.taken} 次`}
              onPress={() => setPicked(d.key)}
              style={{ alignItems: 'center', gap: 6, minWidth: 40 }}
            >
              <View style={{ width: 22, height: 8 + (d.taken / most) * 56, borderRadius: 6, backgroundColor: d.key === day.key ? colors.primary : colors.primaryContainer }} />
              <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>{d.date.getDate()}</Text>
            </Pressable>
          ))}
        </View>
        <Text variant="bodyLarge">{formatDay(day.date)}：吃了 {day.taken} 次藥</Text>
      </Card.Content>
    </Card>
  );
}

