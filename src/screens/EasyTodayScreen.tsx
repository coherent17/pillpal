import { useRef, type ComponentProps } from 'react';
import { Image, Linking, View } from 'react-native';
import { Button, Card, Text, useTheme } from 'react-native-paper';

import { EmptyState } from '../components/EmptyState';
import { MascotFigure } from '../components/Mascot';
import { PillIcon } from '../components/PillIcon';
import { styles } from '../components/ui';
import { countdown, daysUntil, upcoming } from '../lib/daily';
import { runningLow } from '../lib/doses';
import { dosesForDay, focusDose, formatDay, greeting, lastTaken, periodOf, type Dose } from '../lib/schedule';
import { shareText } from '../lib/share';
import { speak } from '../lib/speech';
import type { Data } from '../lib/storage';
import { spokenToday, todayReport } from '../lib/summary';
import { SUCCESS } from '../theme';

/** A very tall button with large lettering. */
function HugeButton({ height = 72, ...props }: ComponentProps<typeof Button> & { height?: number }) {
  const { fontSize, lineHeight } = useTheme().fonts.headlineSmall;
  return <Button mode="contained" {...props} contentStyle={{ minHeight: height }} labelStyle={{ fontSize, lineHeight }} />;
}

function FocusCard({ dose, onToggle }: { dose: Dose; onToggle: (key: string) => void }) {
  const { colors } = useTheme();
  const { key, medicine, time, status } = dose;
  const due = status === 'due';
  const shownAt = useRef(Date.now());

  // The next dose appears where this button was, so a shaky double tap must not record it too.
  function take() {
    if (Date.now() - shownAt.current > 1200) onToggle(key);
  }

  return (
    <Card style={{ borderWidth: 4, borderColor: due ? colors.error : colors.primary }}>
      <Card.Content style={{ alignItems: 'center', gap: 12 }}>
        <Text variant="headlineMedium" style={{ color: due ? colors.error : colors.primary, fontWeight: '700' }}>
          {due ? '該吃藥了' : '下一次'}
        </Text>
        <Text variant="displaySmall">{periodOf(time)} {time}</Text>
        {medicine.photoUri
          ? <Image accessibilityLabel={`${medicine.name}的照片`} source={{ uri: medicine.photoUri }} style={{ width: 160, height: 160, borderRadius: 80 }} />
          : <PillIcon color={medicine.color} shape={medicine.shape} size={140} />}
        <Text variant="headlineLarge" style={{ textAlign: 'center', fontWeight: '700' }}>{medicine.name}</Text>
        {!!(medicine.dose || medicine.meal) && (
          <Text variant="headlineSmall" style={{ textAlign: 'center' }}>{[medicine.dose, medicine.meal].filter(Boolean).join(' · ')}</Text>
        )}
        <View style={{ alignSelf: 'stretch' }}>
          {/* Taking a dose early is possible, but it should not look like the thing to do now. */}
          <HugeButton height={due ? 104 : 72} mode={due ? 'contained' : 'outlined'} icon="check-bold" buttonColor={due ? SUCCESS : undefined} onPress={take}>
            {due ? '我吃了' : '我提早吃了'}
          </HugeButton>
        </View>
      </Card.Content>
    </Card>
  );
}

export function EasyTodayScreen({ data, now, onToggle, onAdd, onNotice }: {
  data: Data;
  now: Date;
  onToggle: (key: string) => void;
  onAdd: () => void;
  onNotice: (text: string) => void;
}) {
  const { colors } = useTheme();
  const { medicines, log, profile } = data;
  const doses = dosesForDay(medicines, log, now);
  const focus = focusDose(doses);
  const previous = lastTaken(doses, log);
  const remaining = doses.filter((d) => d.status !== 'taken').length;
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

  if (doses.length === 0) {
    return <EmptyState icon="pill" title={`${greeting(now)}！`} message="先新增一種藥，我們就會幫您記得吃藥時間。" action="新增第一種藥" onAction={onAdd} />;
  }

  return (
    <View style={styles.stack}>
      <View style={{ alignItems: 'center' }}>
        <Text variant="headlineLarge" style={{ fontWeight: '700', textAlign: 'center' }}>
          {greeting(now)}{profile.name ? `，${profile.name}` : ''}
        </Text>
        <Text variant="headlineSmall">{formatDay(now)}</Text>
      </View>

      {focus ? (
        <>
          <FocusCard key={`${focus.key}|${focus.status}`} dose={focus} onToggle={onToggle} />
          {remaining > 1 && <Text variant="headlineSmall" style={{ textAlign: 'center' }}>之後還有 {remaining - 1} 次</Text>}
        </>
      ) : (
        <Card mode="contained" style={{ backgroundColor: '#e2f1e5' }}>
          <Card.Content style={{ alignItems: 'center', gap: 12 }}>
            <MascotFigure mood="happy" width={140} />
            <Text variant="headlineLarge" style={{ color: SUCCESS, textAlign: 'center', fontWeight: '700' }}>今天的藥都吃完了</Text>
          </Card.Content>
        </Card>
      )}

      {previous && (
        <HugeButton mode="text" icon="undo" onPress={() => onToggle(previous.key)}>
          按錯了，取消 {previous.time}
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
