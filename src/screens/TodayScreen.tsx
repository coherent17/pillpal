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
    return <Text variant="bodyLarge">還沒有藥品，請到「我的藥」新增。</Text>;
  }

  return (
    <View style={styles.stack}>
      <Card mode="contained">
        <Card.Content style={styles.stack}>
          <Text variant="headlineSmall">今天已服用 {taken} / {doses.length} 次</Text>
          <ProgressBar progress={taken / doses.length} style={{ height: 12, borderRadius: 6 }} />
        </Card.Content>
      </Card>
      {doses.map(({ key, medicine, time, status }) => status === 'taken' ? (
        // Finished doses shrink so the remaining ones are easier to find.
        <Card key={key} mode="contained">
          <Card.Content style={styles.stack}>
            <Text variant="titleLarge" style={{ color: SUCCESS }}>✓ {time} {medicine.name}</Text>
            <BigButton mode="text" onPress={() => onToggle(key)}>復原</BigButton>
          </Card.Content>
        </Card>
      ) : (
        <Card key={key} style={status === 'due' && { borderWidth: 3, borderColor: colors.error }}>
          <Card.Content style={styles.stack}>
            <Text variant="headlineMedium">{time}</Text>
            <PillSummary medicine={medicine} title={medicine.name} />
            {status === 'due' && <Text variant="titleMedium" style={{ color: colors.error }}>尚未服用</Text>}
            <BigButton icon="check" onPress={() => onToggle(key)}>我吃了</BigButton>
          </Card.Content>
        </Card>
      ))}
    </View>
  );
}
