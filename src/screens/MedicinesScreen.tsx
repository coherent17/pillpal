import { useState } from 'react';
import { Image, Text, View } from 'react-native';

import { Button, Chip, PillLabel, styles } from '../components/ui';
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
    <View style={{ gap: 12 }}>
      <Text style={styles.title}>My Pills</Text>
      <Button label="+ Add medicine" onPress={onAdd} />
      {used.length > 1 && (
        <View style={styles.row}>
          <Chip label="All" selected={!active} onPress={() => setFilter(null)} />
          {used.map((color) => (
            <Chip key={color} label={color} swatch={PILL_COLORS[color]} selected={active === color} onPress={() => setFilter(color)} />
          ))}
        </View>
      )}
      {shown.map((m) => (
        <View key={m.id} style={styles.card}>
          <Text style={styles.heading}>{m.name}</Text>
          <Text style={styles.body}>{[m.dose, m.times.join(', ')].filter(Boolean).join(' · ')}</Text>
          <PillLabel medicine={m} />
          {m.photoUri && <Image source={{ uri: m.photoUri }} style={styles.photo} />}
          {!!m.notes && <Text style={styles.body}>{m.notes}</Text>}
          <Button kind="plain" label="Edit" onPress={() => onEdit(m)} />
        </View>
      ))}
      {canExportCalendar && medicines.length > 0 && (
        <>
          <Button kind="plain" label="Add reminders to phone calendar" onPress={() => exportCalendar(medicines)} />
          <Text style={styles.body}>If you change a medicine, update your calendar too.</Text>
        </>
      )}
    </View>
  );
}
