import { useState } from 'react';
import { View } from 'react-native';
import { Card, Text } from 'react-native-paper';

import { BigButton, ChoiceChip, PillSummary, styles } from '../components/ui';
import { canExportCalendar, exportCalendar } from '../lib/calendar';
import { PILL_COLORS, type Medicine, type PillColor } from '../lib/types';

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
      <BigButton icon="plus" onPress={onAdd}>Add medicine</BigButton>
      {used.length > 1 && (
        <View style={styles.row}>
          <ChoiceChip label="All" selected={!active} onPress={() => setFilter(null)} />
          {used.map((color) => (
            <ChoiceChip key={color} label={color} swatch={PILL_COLORS[color]} selected={active === color} onPress={() => setFilter(color)} />
          ))}
        </View>
      )}
      {shown.map((m) => (
        <Card key={m.id}>
          <Card.Content style={styles.stack}>
            <PillSummary medicine={m} title={m.name} />
            <Text variant="titleMedium">Every day at {m.times.join(', ')}</Text>
            {!!m.notes && <Text variant="bodyLarge">{m.notes}</Text>}
            <BigButton mode="outlined" icon="pencil" onPress={() => onEdit(m)}>Edit</BigButton>
          </Card.Content>
        </Card>
      ))}
      {canExportCalendar && medicines.length > 0 && (
        <>
          <BigButton mode="contained-tonal" icon="calendar-export" onPress={() => exportCalendar(medicines)}>
            Export to calendar
          </BigButton>
          <Text variant="bodyMedium">Open the file on your phone to get calendar alarms. If you change a medicine, update your calendar too.</Text>
        </>
      )}
    </View>
  );
}
