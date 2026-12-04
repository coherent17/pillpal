import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Card, Text, useTheme } from 'react-native-paper';

import { EmptyState } from '../components/EmptyState';
import { FadeIn } from '../components/FadeIn';
import { Ring } from '../components/Ring';
import { SKY_COLORS, SkyArt, skyAt } from '../components/SkyArt';
import { BigButton, PillSummary, styles } from '../components/ui';
import { dosesForDay, formatDay, greeting, nextStep, periodOf, weekHistory, type Dose, type Period } from '../lib/schedule';
import { daysLeft, runningLow } from '../lib/doses';
import { shareText } from '../lib/share';
import { speak } from '../lib/speech';
import type { Data } from '../lib/storage';
import { spokenToday, todayReport } from '../lib/summary';
import { PILL_COLORS, type DoseLog } from '../lib/types';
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
    <Card style={[{ borderLeftWidth: 10, borderLeftColor: medicine.color === 'White' ? '#8a9a9a' : PILL_COLORS[medicine.color] }, due && { borderWidth: 3, borderColor: colors.error, borderLeftColor: colors.error }]}>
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
              <Text variant="labelMedium">{d.date.getDate()}</Text>
              <View
                style={[
                  styles.center,
                  { width: 38, height: 38, borderRadius: 19, borderWidth: d.key === day.key ? 3 : 1, borderColor: colors.primary },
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

export function TodayScreen({ data, now, onToggle, onAdd, onNotice }: {
  data: Data;
  now: Date;
  onToggle: (key: string) => void;
  onAdd: () => void;
  onNotice: (text: string) => void;
}) {
  const { colors } = useTheme();
  const { medicines, log } = data;
  const doses = dosesForDay(medicines, log, now);
  const taken = doses.filter((d) => d.status === 'taken').length;
  const low = runningLow(medicines);
  const sky = skyAt(now);

  async function tellFamily() {
    try {
      const message = await shareText(todayReport(data, now));
      if (message) onNotice(message);
    } catch {
      onNotice('無法分享。');
    }
  }

  if (doses.length === 0) {
    return <EmptyState icon="pill" title={`${greeting(now)}！`} message="先新增一種藥，我們就會幫您記得吃藥時間。" action="新增第一種藥" onAction={onAdd} />;
  }

  return (
    <View style={styles.stack}>
      <FadeIn>
        <LinearGradient
          colors={SKY_COLORS[sky]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: 24, padding: 20, gap: 14, overflow: 'hidden' }}
        >
          <SkyArt sky={sky} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text variant="headlineMedium" style={{ color: '#fff', fontWeight: '700' }}>
                {greeting(now)}{data.profile.name ? `，${data.profile.name}` : ''}
              </Text>
              <Text variant="bodyLarge" style={{ color: '#fff' }}>{formatDay(now)}</Text>
            </View>
            <Ring done={taken} total={doses.length} />
          </View>
          <Text variant="titleLarge" style={{ color: '#fff' }}>{nextStep(doses, now)}</Text>
          <View style={styles.row}>
            <BigButton mode="contained" buttonColor="#ffffff" textColor="#004d4f" icon="volume-high" onPress={() => speak(spokenToday(data, now))}>唸給我聽</BigButton>
            <BigButton mode="contained" buttonColor="#ffffff" textColor="#004d4f" icon="share-variant" onPress={tellFamily}>告訴家人</BigButton>
          </View>
        </LinearGradient>
      </FadeIn>
      {low.length > 0 && (
        <Card mode="contained" style={{ backgroundColor: '#ffe9bd' }}>
          <Card.Content style={{ gap: 6 }}>
            <Text variant="titleLarge">💊 藥快吃完了</Text>
            {low.map((m) => <Text key={m.id} variant="bodyLarge">{m.name}：剩 {m.stock}（約 {daysLeft(m)} 天）</Text>)}
            <Text variant="bodyMedium">請記得回診或領藥。</Text>
          </Card.Content>
        </Card>
      )}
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
