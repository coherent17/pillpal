import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Card, ProgressBar, Text, useTheme } from 'react-native-paper';

import { EmptyState } from '../components/EmptyState';
import { FadeIn } from '../components/FadeIn';
import { BigButton, PillSummary, styles } from '../components/ui';
import { dosesForDay, formatDay, greeting, nextStep, periodOf, weekHistory, type Dose, type Period } from '../lib/schedule';
import type { DoseLog, Medicine } from '../lib/types';
import { SUCCESS } from '../theme';

const PERIOD_ICONS = {
  凌晨: 'weather-night',
  早上: 'weather-sunset-up',
  中午: 'white-balance-sunny',
  下午: 'weather-partly-cloudy',
  晚上: 'weather-sunset-down',
  睡前: 'bed',
} as const satisfies Record<Period, string>;

function DoseCard({ dose, onToggle }: { dose: Dose; onToggle: (key: string) => void }) {
  const { colors } = useTheme();
  const { key, medicine, time, status } = dose;

  if (status === 'taken') {
    // Finished doses shrink so the remaining ones are easier to find.
    return (
      <Card mode="contained" style={{ backgroundColor: '#e2f1e5' }}>
        <Card.Content style={styles.summary}>
          <MaterialCommunityIcons name="check-circle" size={40} color={SUCCESS} />
          <View style={{ flex: 1 }}>
            <Text variant="titleLarge" style={{ color: SUCCESS }}>{medicine.name}</Text>
            <Text variant="bodyMedium">{time} 已服用</Text>
          </View>
          <BigButton mode="text" onPress={() => onToggle(key)}>復原</BigButton>
        </Card.Content>
      </Card>
    );
  }

  const due = status === 'due';
  return (
    <Card style={due && { borderWidth: 3, borderColor: colors.error }}>
      <Card.Content style={styles.stack}>
        <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'center' }]}>
          <Text variant="headlineMedium">{time}</Text>
          {due && <Text variant="titleMedium" style={{ color: colors.error }}>尚未服用</Text>}
        </View>
        <PillSummary medicine={medicine} title={medicine.name} />
        <BigButton icon="check" onPress={() => onToggle(key)}>我吃了</BigButton>
      </Card.Content>
    </Card>
  );
}

function Week({ log, now }: { log: DoseLog; now: Date }) {
  const { colors } = useTheme();
  const days = weekHistory(log, now);
  const [picked, setPicked] = useState<string>();
  const day = days.find((d) => d.key === picked) ?? days[days.length - 1];

  return (
    <Card>
      <Card.Content style={styles.stack}>
        <Text variant="titleLarge">最近 7 天</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {days.map((d) => (
            <Pressable
              key={d.key}
              accessibilityRole="button"
              accessibilityLabel={`${formatDay(d.date)}，吃了 ${d.taken} 次`}
              onPress={() => setPicked(d.key)}
              style={({ pressed }) => [{ alignItems: 'center', gap: 4 }, pressed && { opacity: 0.6 }]}
            >
              <Text variant="labelMedium">{d.date.getDate()}日</Text>
              <View
                style={[
                  styles.center,
                  { width: 40, height: 40, borderRadius: 20, borderWidth: d.key === day.key ? 3 : 1, borderColor: colors.primary },
                  d.taken > 0 && { backgroundColor: colors.primaryContainer },
                ]}
              >
                <Text variant="titleMedium">{d.taken}</Text>
              </View>
            </Pressable>
          ))}
        </View>
        <Text variant="bodyLarge">{formatDay(day.date)}：吃了 {day.taken} 次藥</Text>
      </Card.Content>
    </Card>
  );
}

export function TodayScreen({ medicines, log, now, onToggle, onAdd }: {
  medicines: Medicine[];
  log: DoseLog;
  now: Date;
  onToggle: (key: string) => void;
  onAdd: () => void;
}) {
  const { colors } = useTheme();
  const doses = dosesForDay(medicines, log, now);
  const taken = doses.filter((d) => d.status === 'taken').length;

  if (doses.length === 0) {
    return <EmptyState icon="pill" title={`${greeting(now)}！`} message="先新增一種藥，我們就會幫您記得吃藥時間。" action="新增第一種藥" onAction={onAdd} />;
  }

  return (
    <View style={styles.stack}>
      <FadeIn>
        <Card mode="contained" style={{ backgroundColor: colors.primary }}>
          <Card.Content style={{ gap: 10 }}>
            <Text variant="headlineMedium" style={{ color: colors.onPrimary }}>{greeting(now)}</Text>
            <Text variant="bodyLarge" style={{ color: colors.onPrimary }}>{formatDay(now)}</Text>
            <Text variant="titleLarge" style={{ color: colors.onPrimary }}>今天已服用 {taken} / {doses.length} 次</Text>
            <ProgressBar progress={taken / doses.length} color="#ffffff" style={{ height: 14, borderRadius: 7, backgroundColor: '#ffffff40' }} />
            <Text variant="titleMedium" style={{ color: colors.onPrimary }}>{nextStep(doses, now)}</Text>
          </Card.Content>
        </Card>
      </FadeIn>
      {doses.map((dose, index) => {
        const period = periodOf(dose.time);
        const first = index === 0 || periodOf(doses[index - 1].time) !== period;
        return (
          <FadeIn key={dose.key} delay={Math.min(index, 5) * 60}>
            <View style={styles.stack}>
              {first && (
                <View style={[styles.row, { alignItems: 'center' }]}>
                  <MaterialCommunityIcons name={PERIOD_ICONS[period]} size={28} color={colors.primary} />
                  <Text variant="titleLarge">{period}</Text>
                </View>
              )}
              {/* The key restarts the animation when a dose changes between taken and not taken. */}
              <FadeIn key={dose.status === 'taken' ? 'taken' : 'open'}>
                <DoseCard dose={dose} onToggle={onToggle} />
              </FadeIn>
            </View>
          </FadeIn>
        );
      })}
      <Week log={log} now={now} />
    </View>
  );
}
