import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Divider, Text, useTheme } from 'react-native-paper';

import { AsNeeded } from '../components/AsNeeded';
import { Card } from '../components/Card';
import { DoseRows } from '../components/DoseRows';
import { EmptyState } from '../components/EmptyState';
import { Ring } from '../components/Ring';
import { BigButton, Notice, StatusPill, styles } from '../components/ui';
import { countdown, daysUntil, upcoming } from '../lib/daily';
import { runningLow, stockText } from '../lib/doses';
import { dosesForDay, formatDay, groupByTime, nextStep, periodOf, weekHistory, type DoseGroup } from '../lib/schedule';
import { shareText } from '../lib/share';
import { speak } from '../lib/speech';
import type { Data } from '../lib/storage';
import { streak } from '../lib/streak';
import { spokenToday, todayReport } from '../lib/summary';
import type { DoseLog } from '../lib/types';
import { SUCCESS } from '../theme';

type Mark = (keys: string[], taken: boolean) => void;

const timeStyle = { fontWeight: '700', fontVariant: ['tabular-nums'] } as const;

/** All the medicines for one time of day: a card to record them, or a single line once they are taken. */
function GroupCard({ group, onMark }: { group: DoseGroup; onMark: Mark }) {
  const { colors } = useTheme();
  const { time, doses, status } = group;
  const open = doses.filter((d) => d.status !== 'taken');
  const many = doses.length > 1;

  if (status === 'taken') {
    return (
      <Card mode="contained" style={{ backgroundColor: '#e8f3ea' }}>
        <Card.Content style={styles.summary}>
          <MaterialCommunityIcons name="check-circle" size={32} color={SUCCESS} />
          <View style={{ flex: 1 }}>
            <Text variant="titleMedium" style={{ color: SUCCESS, fontWeight: '700' }}>{doses.map((d) => d.medicine.name).join('、')}</Text>
            <Text variant="bodyMedium">{time} 已服用{many ? ` ${doses.length} 種` : ''}</Text>
          </View>
          <Button onPress={() => onMark(doses.map((d) => d.key), false)}>復原</Button>
        </Card.Content>
      </Card>
    );
  }

  const due = status === 'due';
  return (
    <Card style={due ? { borderColor: colors.error, borderWidth: 1.5 } : undefined}>
      <Card.Content style={styles.stack}>
        <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'center', flexWrap: 'nowrap' }]}>
          <View>
            <Text variant="headlineMedium" style={timeStyle}>{time}</Text>
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{periodOf(time)}{many ? ` · 一起吃 ${doses.length} 種` : ''}</Text>
          </View>
          <StatusPill label={due ? '尚未服用' : '待服用'} tone={due ? 'due' : 'wait'} />
        </View>
        <DoseRows doses={doses} toggles={many} onMark={onMark} />
        <BigButton icon={many ? 'check-all' : 'check'} onPress={() => onMark(open.map((d) => d.key), true)}>
          {!many ? '我吃了' : open.length === doses.length ? `全部吃了（${open.length} 種）` : `其餘 ${open.length} 種吃了`}
        </BigButton>
      </Card.Content>
    </Card>
  );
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
        <Text variant="titleMedium" style={{ fontWeight: '700' }}>最近 7 天</Text>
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

export function TodayScreen({ data, now, onMark, onAdd, onNotice }: {
  data: Data;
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
  const left = doses.length - taken;
  const low = runningLow(medicines);
  const visit = upcoming(data.appointments, now).find((a) => daysUntil(a.date, now) <= 14);
  const days = streak(log, now);

  async function tellFamily() {
    try {
      const message = await shareText(todayReport(data, now));
      if (message) onNotice(message);
    } catch {
      onNotice('無法分享。');
    }
  }

  if (medicines.length === 0) {
    return <EmptyState icon="pill" title="還沒有藥品" message="先新增一種藥，我們就會幫您記得吃藥時間。" action="新增第一種藥" onAction={onAdd} />;
  }

  return (
    <View style={styles.stack}>
      <Card>
        <Card.Content style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
          <Ring done={taken} total={doses.length} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="titleLarge" style={{ fontWeight: '700' }}>
              {doses.length === 0 ? '今天沒有定時的藥' : left === 0 ? '今天都完成了' : `還有 ${left} 次要吃`}
            </Text>
            {left > 0 && nextStep(doses, now).startsWith('下一次') && (
              <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>{nextStep(doses, now)}</Text>
            )}
            {days > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <MaterialCommunityIcons name="fire" size={20} color="#c77700" />
                <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>連續 {days} 天</Text>
              </View>
            )}
          </View>
        </Card.Content>
        <Divider />
        <View style={{ flexDirection: 'row' }}>
          <Button icon="volume-high" style={{ flex: 1, borderRadius: 0 }} contentStyle={{ minHeight: 52 }} onPress={() => speak(spokenToday(data, now))}>唸給我聽</Button>
          <View style={{ width: 1, backgroundColor: colors.outlineVariant }} />
          <Button icon="share-variant" style={{ flex: 1, borderRadius: 0 }} contentStyle={{ minHeight: 52 }} onPress={tellFamily}>告訴家人</Button>
        </View>
      </Card>

      {visit && (
        <Notice icon="hospital-building" tone="info">
          <Text variant="titleMedium">{visit.title}：{countdown(visit.date, now)}</Text>
          <Text variant="bodyMedium">{visit.date}，記得帶健保卡和藥袋。</Text>
        </Notice>
      )}
      {low.length > 0 && (
        <Notice icon="package-variant" tone="warn">
          <Text variant="titleMedium">藥快吃完了，請記得回診或領藥</Text>
          {low.map((m) => <Text key={m.id} variant="bodyMedium">{m.name}：{stockText(m)}</Text>)}
        </Notice>
      )}

      {groups.map((group) => <GroupCard key={group.time} group={group} onMark={onMark} />)}

      <AsNeeded medicines={medicines} log={log} now={now} onMark={onMark} />
      <Week log={log} now={now} />
    </View>
  );
}
