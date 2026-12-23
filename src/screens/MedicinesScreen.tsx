import { useState } from 'react';
import { View, View as Band } from 'react-native';
import { Chip, Text } from 'react-native-paper';

import { EmptyState } from '../components/EmptyState';
import { FadeIn } from '../components/FadeIn';
import { BigButton, ChoiceChip, PillSummary, styles } from '../components/ui';
import { canExportCalendar, exportCalendar } from '../lib/calendar';
import { stockText } from '../lib/doses';
import { describeSchedule } from '../lib/schedule';
import { PILL_COLORS, type Medicine, type PillColor } from '../lib/types';
import { COLOR_LABELS } from '../lib/zh';
import { Card } from '../components/Card';

export function MedicinesScreen({ medicines, onAdd, onEdit }: {
  medicines: Medicine[];
  onAdd: () => void;
  onEdit: (medicine: Medicine) => void;
}) {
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
        <View style={styles.row}>
          <ChoiceChip label="全部" selected={!active} onPress={() => setFilter(null)} />
          {used.map((color) => (
            <ChoiceChip key={color} label={COLOR_LABELS[color]} swatch={PILL_COLORS[color]} selected={active === color} onPress={() => setFilter(color)} />
          ))}
        </View>
      )}
      {shown.map((m, index) => (
        <FadeIn key={m.id} delay={Math.min(index, 5) * 60}>
          <Card onPress={() => onEdit(m)} accessibilityLabel={`編輯${m.name}`}>
            {/* A band in the pill's own color makes each medicine easy to pick out. */}
            <Band style={{ height: 12, borderTopLeftRadius: 12, borderTopRightRadius: 12, backgroundColor: m.color === 'White' ? '#b8c7c7' : PILL_COLORS[m.color] }} />
            <Card.Content style={[styles.stack, { paddingTop: 12 }]}>
              <PillSummary medicine={m} title={m.name} />
              <View style={styles.row}>
                <Chip icon="calendar">{describeSchedule(m, new Date())}</Chip>
                {m.times.map((time) => <Chip key={time} icon="clock-outline">{time}</Chip>)}
              </View>
              {m.stock !== undefined && <Text variant="titleMedium">{stockText(m)}</Text>}
              {!!m.notes && <Text variant="bodyLarge" numberOfLines={2}>{m.notes}</Text>}
              <Text variant="labelLarge">點一下可編輯</Text>
            </Card.Content>
          </Card>
        </FadeIn>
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
