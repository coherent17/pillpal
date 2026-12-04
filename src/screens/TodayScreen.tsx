import { Image, Text, View } from 'react-native';

import { Button, PillLabel, styles, theme } from '../components/ui';
import { dosesForDay } from '../lib/schedule';
import type { DoseLog, Medicine } from '../lib/types';

export function TodayScreen({ medicines, log, now, onToggle }: {
  medicines: Medicine[];
  log: DoseLog;
  now: Date;
  onToggle: (key: string) => void;
}) {
  const doses = dosesForDay(medicines, log, now);
  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.title}>Today</Text>
      {doses.length === 0 && <Text style={styles.body}>No medicines yet. Add one under “My Pills”.</Text>}
      {doses.map(({ key, medicine, time, status }) => (
        <View key={key} style={[styles.card, status === 'due' && { borderWidth: 3, borderColor: theme.danger }]}>
          <Text style={styles.heading}>{time} · {medicine.name}</Text>
          {!!medicine.dose && <Text style={styles.body}>{medicine.dose}</Text>}
          <PillLabel medicine={medicine} />
          {medicine.photoUri && <Image source={{ uri: medicine.photoUri }} style={styles.photo} />}
          {status === 'due' && <Text style={[styles.body, { color: theme.danger }]}>Not taken yet</Text>}
          {status === 'taken' ? (
            <>
              <Text style={[styles.heading, { color: theme.success }]}>✓ Taken</Text>
              <Button kind="plain" label="Undo" onPress={() => onToggle(key)} />
            </>
          ) : (
            <Button label="I took it" onPress={() => onToggle(key)} />
          )}
        </View>
      ))}
    </View>
  );
}
