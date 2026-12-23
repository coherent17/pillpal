import { useState } from 'react';
import { View } from 'react-native';
import { Text, TextInput, useTheme } from 'react-native-paper';

import { countdown, daysFromNow, parseDate, upcoming, type Appointment } from '../lib/daily';
import { BigButton, ChoiceChip, styles } from './ui';
import { Card } from './Card';

const QUICK = [{ label: '1 週後', days: 7 }, { label: '4 週後', days: 28 }, { label: '3 個月後', days: 84 }];

/** Clinic visits and prescription pickups. */
export function Appointments({ list, onChange }: { list: Appointment[]; onChange: (list: Appointment[]) => void }) {
  const { colors } = useTheme();
  const now = new Date();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [error, setError] = useState('');

  function add() {
    const parsed = parseDate(date, now);
    if (!parsed || parsed < daysFromNow(now, 0)) return setError('請輸入今天以後的日期，例如 12/20。');
    setError('');
    onChange([...list, { id: `${Date.now()}`, date: parsed, title: title.trim() || '回診' }]);
    setTitle('');
    setDate('');
  }

  return (
    <View style={styles.stack}>
      {upcoming(list, now).map((a) => (
        <Card key={a.id}>
          <Card.Content style={{ gap: 6 }}>
            <Text variant="headlineSmall" style={{ color: colors.primary }}>{countdown(a.date, now)}</Text>
            <Text variant="titleLarge">{a.title}</Text>
            <Text variant="bodyLarge">{a.date}</Text>
            <BigButton mode="text" textColor={colors.error} onPress={() => onChange(list.filter((x) => x.id !== a.id))}>移除</BigButton>
          </Card.Content>
        </Card>
      ))}
      <Card>
        <Card.Content style={styles.stack}>
          <Text variant="titleLarge">新增回診／領藥日</Text>
          <TextInput mode="outlined" label="事項（例如：心臟科回診）" value={title} onChangeText={setTitle} />
          <View style={styles.row}>
            {QUICK.map((q) => <ChoiceChip key={q.days} label={q.label} selected={date === daysFromNow(now, q.days)} onPress={() => setDate(daysFromNow(now, q.days))} />)}
          </View>
          <TextInput mode="outlined" label="日期（例如：12/20）" value={date} onChangeText={setDate} />
          {!!error && <Text accessibilityRole="alert" variant="titleMedium" style={{ color: colors.error }}>{error}</Text>}
          <BigButton icon="calendar-plus" onPress={add}>加入</BigButton>
          <Text variant="bodyMedium">Android／iPhone App 會在前一天晚上 6 點提醒；網頁版請打開 App 查看倒數。</Text>
        </Card.Content>
      </Card>
    </View>
  );
}
