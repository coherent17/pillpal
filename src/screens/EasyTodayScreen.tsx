import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRef, type ComponentProps, type ReactNode } from 'react';
import { Image, Linking, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';

import { AsNeeded } from '../components/AsNeeded';
import { DoseRows } from '../components/DoseRows';
import { EmptyState } from '../components/EmptyState';
import { PillIcon } from '../components/PillIcon';
import { styles } from '../components/ui';
import { countdown, daysUntil, upcoming } from '../lib/daily';
import { runningLow } from '../lib/doses';
import { photoSource } from '../lib/photos';
import { dosesForDay, focusGroup, formatDay, greeting, groupByTime, lastBatch, periodOf, type DoseGroup } from '../lib/schedule';
import { shareText } from '../lib/share';
import { speak } from '../lib/speech';
import type { Data } from '../lib/storage';
import { spokenToday, todayReport } from '../lib/summary';
import { SUCCESS } from '../theme';
import { Card } from '../components/Card';

/** A very tall button with large lettering. */
function HugeButton({ height = 72, ...props }: ComponentProps<typeof Button> & { height?: number }) {
  const { fontSize, lineHeight } = useTheme().fonts.headlineSmall;
  return <Button mode="contained" {...props} contentStyle={{ minHeight: height }} labelStyle={{ fontSize, lineHeight }} />;
}

type Mark = (keys: string[], taken: boolean) => void;

function FocusCard({ group, onMark }: { group: DoseGroup; onMark: Mark }) {
  const { colors } = useTheme();
  const { time, doses, status } = group;
  const due = status === 'due';
  const single = doses.length === 1 ? doses[0].medicine : null;
  const open = doses.filter((d) => d.status !== 'taken');
  const shownAt = useRef(Date.now());

  // The next medicines appear where this button was, so a shaky double tap must not record them too.
  const guarded: Mark = (keys, taken) => {
    if (Date.now() - shownAt.current > 1200) onMark(keys, taken);
  };

  const label = single ? (due ? '我吃了' : '我提早吃了')
    : open.length < doses.length ? `其餘 ${open.length} 種吃了`
      : due ? `全部吃了（${open.length} 種）` : '全部提早吃了';

  return (
    <Card style={{ borderWidth: 4, borderColor: due ? colors.error : colors.primary }}>
      <Card.Content style={{ alignItems: 'center', gap: 12 }}>
        <Text variant="headlineMedium" style={{ color: due ? colors.error : colors.primary, fontWeight: '700' }}>
          {due ? '該吃藥了' : '下一次'}
        </Text>
        <Text variant={single ? 'displaySmall' : 'headlineMedium'}>{periodOf(time)} {time}</Text>
        {single ? (
          <>
            {single.photoUri
              ? <Image accessibilityLabel={`${single.name}的照片`} source={{ uri: photoSource(single.photoUri) }} style={{ width: 120, height: 120, borderRadius: 60 }} />
              : <PillIcon color={single.color} shape={single.shape} size={110} />}
            <Text variant="headlineLarge" style={{ textAlign: 'center', fontWeight: '700' }}>{single.name}</Text>
            {!!(single.dose || single.meal) && (
              <Text variant="headlineSmall" style={{ textAlign: 'center' }}>{[single.dose, single.meal].filter(Boolean).join(' · ')}</Text>
            )}
          </>
        ) : (
          <View style={{ alignSelf: 'stretch' }}>
            <DoseRows large doses={doses} onMark={guarded} />
          </View>
        )}
        <View style={{ alignSelf: 'stretch' }}>
          {/* Taking a dose early is possible, but it should not look like the thing to do now. */}
          <HugeButton
            height={due ? 104 : 72}
            mode={due ? 'contained' : 'outlined'}
            icon={single ? 'check-bold' : 'check-all'}
            buttonColor={due ? SUCCESS : undefined}
            onPress={() => guarded(open.map((d) => d.key), true)}
          >
            {label}
          </HugeButton>
        </View>
      </Card.Content>
    </Card>
  );
}

export function EasyTodayScreen({ data, now, voice, onMark, onAdd, onNotice }: {
  /** Shown right under the medicine to be taken. */
  voice?: ReactNode;
  data: Data;
  now: Date;
  onMark: Mark;
  onAdd: () => void;
  onNotice: (text: string) => void;
}) {
  const { colors } = useTheme();
  const { medicines, log, profile } = data;
  const doses = dosesForDay(medicines, log, now);
  const groups = groupByTime(doses);
  const focus = focusGroup(groups);
  const previous = lastBatch(doses, log);
  const remaining = groups.filter((g) => g.status !== 'taken').length;
  const low = runningLow(medicines);
  const visit = upcoming(data.appointments, now).find((a) => daysUntil(a.date, now) <= 7);
  const phone = profile.contactPhone.replace(/[^\d+#*]/g, '');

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
      {/* Kept to one short line so the button below stays on screen, even with the largest text. */}
      <Text variant="titleLarge" style={{ textAlign: 'center' }}>{formatDay(now)}</Text>

      {focus ? (
        <>
          <FocusCard key={`${focus.time}|${focus.status}`} group={focus} onMark={onMark} />
          {remaining > 1 && <Text variant="headlineSmall" style={{ textAlign: 'center' }}>之後還有 {remaining - 1} 次</Text>}
        </>
      ) : (
        <Card mode="contained" style={{ backgroundColor: '#e2f1e5' }}>
          <Card.Content style={{ alignItems: 'center', gap: 12 }}>
            <MaterialCommunityIcons name="check-circle" size={96} color={SUCCESS} />
            <Text variant="headlineLarge" style={{ color: SUCCESS, textAlign: 'center', fontWeight: '700' }}>
              {doses.length ? '今天的藥都吃完了' : '今天沒有要定時吃的藥'}
            </Text>
          </Card.Content>
        </Card>
      )}

      {voice}

      <AsNeeded large medicines={medicines} log={log} now={now} onMark={onMark} />

      {previous.length > 0 && (
        <HugeButton mode="text" icon="undo" onPress={() => onMark(previous.map((d) => d.key), false)}>
          按錯了，取消 {previous.length > 1 ? `${previous.length} 種` : previous[0].time}
        </HugeButton>
      )}

      <HugeButton icon="volume-high" onPress={() => speak(spokenToday(data, now))}>唸給我聽</HugeButton>
      {phone ? (
        <HugeButton mode="contained-tonal" icon="phone" onPress={() => Linking.openURL(`tel:${phone}`).catch(() => onNotice('無法撥打電話。'))}>
          打給{profile.contactName || '家人'}
        </HugeButton>
      ) : (
        <HugeButton mode="contained-tonal" icon="share-variant" onPress={tellFamily}>告訴家人</HugeButton>
      )}

      {visit && <Text variant="headlineSmall">🏥 {visit.title}：{countdown(visit.date, now)}</Text>}
      {low.length > 0 && <Text variant="headlineSmall" style={{ color: colors.error }}>💊 藥快吃完了：{low.map((m) => m.name).join('、')}</Text>}

      <Card>
        <Card.Content style={{ gap: 12 }}>
          <Text variant="headlineSmall" style={{ fontWeight: '700' }}>今天的藥</Text>
          {doses.map((d) => (
            <Text key={d.key} variant="titleLarge" style={{ color: d.status === 'taken' ? SUCCESS : d.status === 'due' ? colors.error : colors.onSurface }}>
              {d.status === 'taken' ? '✅' : '⬜'} {d.time} {d.medicine.name}
            </Text>
          ))}
        </Card.Content>
      </Card>
    </View>
  );
}
