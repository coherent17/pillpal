import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Animated, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { AsNeeded } from '../components/AsNeeded';
import { DoseRows } from '../components/DoseRows';
import { EmptyState } from '../components/EmptyState';
import { FadeIn } from '../components/FadeIn';
import { Garden } from '../components/Garden';
import { Achievements } from '../components/Achievements';
import { Mascot } from '../components/Mascot';
import { WaterCard } from '../components/WaterCard';
import { PressableScale } from '../components/PressableScale';
import { Ring } from '../components/Ring';
import { SKY_COLORS, SkyArt, skyAt } from '../components/SkyArt';
import { BigButton, PillSummary, styles } from '../components/ui';
import { dateKey, dosesForDay, formatDay, greeting, groupByTime, nextStep, periodOf, weekHistory, type Dose, type DoseGroup, type Period } from '../lib/schedule';
import type { Outfit } from '../lib/badges';
import { moodFor } from '../lib/cheer';
import { countdown, daysUntil, upcoming } from '../lib/daily';
import { runningLow, stockText } from '../lib/doses';
import { useGlide, useLoop } from '../lib/useMotion';
import { shareText } from '../lib/share';
import { speak } from '../lib/speech';
import type { Data } from '../lib/storage';
import { spokenToday, todayReport } from '../lib/summary';
import { PILL_COLORS, type DoseLog } from '../lib/types';
import { SUCCESS } from '../theme';
import { Card } from '../components/Card';

const PERIOD_ICONS = {
  凌晨: 'weather-night',
  早上: 'weather-sunset-up',
  中午: 'white-balance-sunny',
  下午: 'weather-partly-cloudy',
  晚上: 'weather-sunset-down',
  睡前: 'bed',
} as const satisfies Record<Period, string>;

/** Draws the eye to a missed dose by breathing slowly. */
function Overdue({ color }: { color: string }) {
  const pulse = useLoop(800);
  return (
    <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }}>
      <Text variant="titleMedium" style={{ color: '#fff', backgroundColor: color, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, overflow: 'hidden' }}>
        尚未服用
      </Text>
    </Animated.View>
  );
}

type Mark = (keys: string[], taken: boolean) => void;

/** Several medicines at the same time share one card and one button. */
function GroupCard({ group, onMark }: { group: DoseGroup; onMark: Mark }) {
  const { colors } = useTheme();
  const { time, doses, status } = group;
  const open = doses.filter((d) => d.status !== 'taken');

  if (status === 'taken') {
    return (
      <Card mode="contained" style={{ backgroundColor: '#e2f1e5' }}>
        <Card.Content style={styles.summary}>
          <MaterialCommunityIcons name="check-circle" size={40} color={SUCCESS} />
          <View style={{ flex: 1 }}>
            <Text variant="titleLarge" style={{ color: SUCCESS }}>{doses.map((d) => d.medicine.name).join('、')}</Text>
            <Text variant="bodyMedium">{time} 已服用 {doses.length} 種</Text>
          </View>
          <BigButton mode="text" onPress={() => onMark(doses.map((d) => d.key), false)}>復原</BigButton>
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
          {due && <Overdue color={colors.error} />}
        </View>
        <Text variant="titleMedium">這個時間一起吃 {doses.length} 種藥</Text>
        <DoseRows doses={doses} onMark={onMark} />
        <BigButton icon="check-all" onPress={() => onMark(open.map((d) => d.key), true)}>
          {open.length === doses.length ? `全部吃了（${open.length} 種）` : `其餘 ${open.length} 種吃了`}
        </BigButton>
      </Card.Content>
    </Card>
  );
}

function DoseCard({ dose, onMark }: { dose: Dose; onMark: Mark }) {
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
          <BigButton mode="text" onPress={() => onMark([key], false)}>復原</BigButton>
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
          {due && <Overdue color={colors.error} />}
        </View>
        <PillSummary medicine={medicine} title={medicine.name} />
        <BigButton icon="check" onPress={() => onMark([key], true)}>我吃了</BigButton>
      </Card.Content>
    </Card>
  );
}

function Bar({ share, active }: { share: number; active: boolean }) {
  const { colors } = useTheme();
  const height = useGlide(8 + share * 72);
  return <View style={{ width: 22, height, borderRadius: 11, backgroundColor: active ? colors.primary : '#9fd8d4' }} />;
}

function Week({ log, now }: { log: DoseLog; now: Date }) {
  const { colors } = useTheme();
  const days = weekHistory(log, now);
  const [picked, setPicked] = useState<string>();
  const day = days.find((d) => d.key === picked) ?? days[days.length - 1];
  const most = Math.max(1, ...days.map((d) => d.taken));

  return (
    <Card>
      <Card.Content style={styles.stack}>
        <Text variant="titleLarge">最近 7 天</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          {days.map((d) => (
            <PressableScale
              key={d.key}
              accessibilityLabel={`${formatDay(d.date)}，吃了 ${d.taken} 次`}
              onPress={() => setPicked(d.key)}
              style={{ alignItems: 'center', gap: 6, minWidth: 40 }}
            >
              <Text variant="titleMedium">{d.taken}</Text>
              <Bar share={d.taken / most} active={d.key === day.key} />
              <Text variant="labelMedium">{d.date.getDate()}</Text>
            </PressableScale>
          ))}
        </View>
        <Text variant="bodyLarge">{formatDay(day.date)}：吃了 {day.taken} 次藥</Text>
      </Card.Content>
    </Card>
  );
}

export function TodayScreen({ data, now, outfit, onOutfit, onWater, onMark, onAdd, onNotice }: {
  data: Data;
  outfit: Outfit;
  onOutfit: (outfit: Outfit) => void;
  onWater: (change: number) => void;
  now: Date;
  onMark: Mark;
  onAdd: () => void;
  onNotice: (text: string) => void;
}) {
  const { colors } = useTheme();
  const { medicines, log } = data;
  const doses = dosesForDay(medicines, log, now);
  const groups = groupByTime(doses);
  const taken = doses.filter((d) => d.status === 'taken').length;
  const low = runningLow(medicines);
  const sky = skyAt(now);
  const visit = upcoming(data.appointments, now).find((a) => daysUntil(a.date, now) <= 14);

  async function tellFamily() {
    try {
      const message = await shareText(todayReport(data, now));
      if (message) onNotice(message);
    } catch {
      onNotice('無法分享。');
    }
  }

  if (medicines.length === 0) {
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
          <Mascot mood={moodFor(doses, now)} outfit={outfit} />
          <Text variant="titleLarge" style={{ color: '#fff' }}>{nextStep(doses, now) || '今天沒有排定時間的藥'}</Text>
          <View style={styles.row}>
            <BigButton mode="contained" buttonColor="#ffffff" textColor="#004d4f" icon="volume-high" onPress={() => speak(spokenToday(data, now))}>唸給我聽</BigButton>
            <BigButton mode="contained" buttonColor="#ffffff" textColor="#004d4f" icon="share-variant" onPress={tellFamily}>告訴家人</BigButton>
          </View>
        </LinearGradient>
      </FadeIn>
      {visit && (
        <Card mode="contained" style={{ backgroundColor: '#ede7f6' }}>
          <Card.Content style={{ gap: 4 }}>
            <Text variant="titleLarge" style={{ color: '#311b6b' }}>🏥 {visit.title}：{countdown(visit.date, now)}</Text>
            <Text variant="bodyLarge" style={{ color: '#311b6b' }}>{visit.date}，記得帶健保卡和藥袋。</Text>
          </Card.Content>
        </Card>
      )}
      {low.length > 0 && (
        <Card mode="contained" style={{ backgroundColor: '#ffe9bd' }}>
          <Card.Content style={{ gap: 6 }}>
            <Text variant="titleLarge">💊 藥快吃完了</Text>
            {low.map((m) => <Text key={m.id} variant="bodyLarge">{m.name}：{stockText(m)}</Text>)}
            <Text variant="bodyMedium">請記得回診或領藥。</Text>
          </Card.Content>
        </Card>
      )}
      {groups.map((group, index) => {
        const period = periodOf(group.time);
        const first = index === 0 || periodOf(groups[index - 1].time) !== period;
        return (
          <FadeIn key={group.time} delay={Math.min(index, 5) * 60}>
            <View style={styles.stack}>
              {first && (
                <View style={[styles.row, { alignItems: 'center' }]}>
                  <MaterialCommunityIcons name={PERIOD_ICONS[period]} size={28} color={colors.primary} />
                  <Text variant="titleLarge">{period}</Text>
                </View>
              )}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {/* A timeline down the side shows how far through the day you are. */}
                <View style={{ width: 20, alignItems: 'center' }}>
                  <View style={{ width: 3, height: 22, backgroundColor: '#9fd8d4' }} />
                  <MaterialCommunityIcons
                    name={group.status === 'taken' ? 'check-circle' : group.status === 'due' ? 'alert-circle' : 'circle-outline'}
                    size={20}
                    color={group.status === 'taken' ? SUCCESS : group.status === 'due' ? colors.error : colors.primary}
                  />
                  <View style={{ width: 3, flex: 1, backgroundColor: '#9fd8d4' }} />
                </View>
                {/* The key restarts the animation when a dose changes between taken and not taken. */}
                <View style={{ flex: 1 }}>
                  <FadeIn key={group.status === 'taken' ? 'taken' : 'open'}>
                    {group.doses.length > 1
                      ? <GroupCard group={group} onMark={onMark} />
                      : <DoseCard dose={group.doses[0]} onMark={onMark} />}
                  </FadeIn>
                </View>
              </View>
            </View>
          </FadeIn>
        );
      })}
      <AsNeeded medicines={medicines} log={log} now={now} onMark={onMark} />
      <WaterCard cups={data.water[dateKey(now)] ?? 0} onChange={onWater} />
      <Garden log={log} now={now} />
      <Achievements data={data} now={now} outfit={outfit} onOutfit={onOutfit} />
      <Week log={log} now={now} />
    </View>
  );
}
