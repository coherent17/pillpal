import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Chip, Text, useTheme } from 'react-native-paper';

import { EmptyState } from '../components/EmptyState';
import { BigButton, ChoiceChip, PillAvatar, styles } from '../components/ui';
import { canExportCalendar, exportCalendar } from '../lib/calendar';
import { describeSchedule } from '../lib/schedule';
import { PILL_COLORS, type Medicine, type PillColor } from '../lib/types';
import { COLOR_LABELS } from '../lib/zh';
import { Card } from '../components/Card';

export function MedicinesScreen({ medicines, onAdd, onEdit }: {
  medicines: Medicine[];
  onAdd: () => void;
  onEdit: (medicine: Medicine) => void;
}) {
  const colors = useTheme().colors;
  const [filter, setFilter] = useState<PillColor | null>(null);
  const used = (Object.keys(PILL_COLORS) as PillColor[]).filter((c) => medicines.some((m) => m.color === c));
  const active = filter && used.includes(filter) ? filter : null;
  const shown = active ? medicines.filter((m) => m.color === active) : medicines;

  if (medicines.length === 0) {
    return <EmptyState icon="medical-bag" title="還沒有藥品" message="新增藥品，或到「查藥」找到後直接加入。" action="新增藥品" onAction={onAdd} />;
  }

  return (
    <View style={styles.stack}>
      <BigButton icon="plus" onPress={onAdd}>新增藥品</BigButton>
      {used.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <ChoiceChip label="全部" selected={!active} onPress={() => setFilter(null)} />
          {used.map((color) => (
            <ChoiceChip key={color} label={COLOR_LABELS[color]} swatch={PILL_COLORS[color]} selected={active === color} onPress={() => setFilter(color)} />
          ))}
        </ScrollView>
      )}
      {shown.map((m) => (
        <View key={m.id}>
          <Card onPress={() => onEdit(m)} accessibilityLabel={`編輯${m.name}`}>
            <Card.Content style={{ gap: 10, padding: 14 }}>
              <View style={styles.summary}>
                <PillAvatar medicine={m} size={52} />
                <View style={{ flex: 1 }}>
                  <Text variant="titleMedium" style={{ fontWeight: '700' }}>{m.name}</Text>
                  <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
                    {[m.dose, m.meal].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={26} color={colors.outline} />
              </View>
              <View style={[styles.row, { gap: 6 }]}>
                <Chip compact icon="calendar">{describeSchedule(m, new Date())}</Chip>
                {m.times.map((time) => <Chip compact key={time} icon="clock-outline">{time}</Chip>)}
                {m.stock !== undefined && <Chip compact icon="package-variant">剩 {m.stock}</Chip>}
              </View>
            </Card.Content>
          </Card>
        </View>
      ))}
      {canExportCalendar && (
        <>
          <BigButton mode="contained-tonal" icon="calendar-export" onPress={() => exportCalendar(medicines)}>
            匯出到行事曆
          </BigButton>
          <Text variant="bodyMedium">在手機上開啟檔案即可加入行事曆提醒。修改藥品後，請記得同步更新行事曆。</Text>
        </>
      )}
    </View>
  );
}
