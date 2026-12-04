import { useState } from 'react';
import { View } from 'react-native';
import { Card, Text } from 'react-native-paper';

import { BigButton, ChoiceChip, PillSummary, styles } from '../components/ui';
import { canExportCalendar, exportCalendar } from '../lib/calendar';
import { PILL_COLORS, type Medicine, type PillColor } from '../lib/types';
import { COLOR_LABELS } from '../lib/zh';

export function MedicinesScreen({ medicines, onAdd, onEdit }: {
  medicines: Medicine[];
  onAdd: () => void;
  onEdit: (medicine: Medicine) => void;
}) {
  const [filter, setFilter] = useState<PillColor | null>(null);
  const used = (Object.keys(PILL_COLORS) as PillColor[]).filter((c) => medicines.some((m) => m.color === c));
  const active = filter && used.includes(filter) ? filter : null;
  const shown = active ? medicines.filter((m) => m.color === active) : medicines;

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
      {shown.map((m) => (
        <Card key={m.id}>
          <Card.Content style={styles.stack}>
            <PillSummary medicine={m} title={m.name} />
            <Text variant="titleMedium">每天 {m.times.join('、')}</Text>
            {!!m.notes && <Text variant="bodyLarge" numberOfLines={3}>{m.notes}</Text>}
            <BigButton mode="outlined" icon="pencil" onPress={() => onEdit(m)}>編輯</BigButton>
          </Card.Content>
        </Card>
      ))}
      {canExportCalendar && medicines.length > 0 && (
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
