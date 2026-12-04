import { View } from 'react-native';
import { Card, ProgressBar, Text, useTheme } from 'react-native-paper';

import { BigButton, PillSummary, styles } from '../components/ui';
import { dosesForDay } from '../lib/schedule';
import type { DoseLog, Medicine } from '../lib/types';
import { SUCCESS } from '../theme';

export function TodayScreen({ medicines, log, now, onToggle }: {
  medicines: Medicine[];
  log: DoseLog;
  now: Date;
  onToggle: (key: string) => void;
}) {
  const { colors } = useTheme();
  const doses = dosesForDay(medicines, log, now);
  const taken = doses.filter((d) => d.status === 'taken').length;

  if (doses.length === 0) {
    return <Text variant="bodyLarge">No medicines yet. Add one under “My Pills”.</Text>;
  }

  return (
    <View style={styles.stack}>
      <Card mode="contained">
        <Card.Content style={styles.stack}>
          <Text variant="headlineSmall">{taken} of {doses.length} taken today</Text>
          <ProgressBar progress={taken / doses.length} style={{ height: 12, borderRadius: 6 }} />
        </Card.Content>
      </Card>
      {doses.map(({ key, medicine, time, status }) => (
        <Card key={key} style={status === 'due' && { borderWidth: 3, borderColor: colors.error }}>
          <Card.Content style={styles.stack}>
            <Text variant="headlineMedium">{time}</Text>
            <PillSummary medicine={medicine} title={medicine.name} />
            {status === 'due' && <Text variant="titleMedium" style={{ color: colors.error }}>Not taken yet</Text>}
            {status === 'taken' ? (
              <>
                <Text variant="titleLarge" style={{ color: SUCCESS }}>✓ Taken</Text>
                <BigButton mode="text" onPress={() => onToggle(key)}>Undo</BigButton>
              </>
            ) : (
              <BigButton icon="check" onPress={() => onToggle(key)}>I took it</BigButton>
            )}
          </Card.Content>
        </Card>
      ))}
    </View>
  );
}
