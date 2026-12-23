import { useState } from 'react';
import { Text } from 'react-native-paper';

import { clock, dateKey, takenAsNeeded } from '../lib/schedule';
import type { DoseLog, Medicine } from '../lib/types';
import { BigButton, PillSummary, styles } from './ui';
import { Card } from './Card';

function AsNeededCard({ medicine, log, now, large, onMark }: Props & { medicine: Medicine }) {
  const [confirming, setConfirming] = useState(false);
  const taken = takenAsNeeded(medicine.id, log, now);
  const last = taken[taken.length - 1];

  function press() {
    // Taking a second one the same day has to be meant.
    if (last && !confirming) return setConfirming(true);
    setConfirming(false);
    const time = new Date();
    onMark([`${dateKey(time)}|${medicine.id}|${clock(time)}`], true);
  }

  return (
    <Card>
      <Card.Content style={styles.stack}>
        <PillSummary medicine={medicine} title={medicine.name} />
        {last && (
          <Text variant={large ? 'headlineSmall' : 'titleMedium'}>今天吃了 {taken.length} 次，上次 {last.time}</Text>
        )}
        {confirming && (
          <Text accessibilityRole="alert" variant="titleMedium">兩次要間隔多久，請依藥袋指示。確定現在又吃了嗎？</Text>
        )}
        <BigButton mode={confirming ? 'contained' : 'contained-tonal'} icon="plus" onPress={press}>
          {confirming ? '確定，再記一次' : '現在吃了一次'}
        </BigButton>
        {confirming && <BigButton mode="text" onPress={() => setConfirming(false)}>不是，取消</BigButton>}
        {last && !confirming && <BigButton mode="text" icon="undo" onPress={() => onMark([last.key], false)}>取消 {last.time} 的紀錄</BigButton>}
      </Card.Content>
    </Card>
  );
}

interface Props {
  log: DoseLog;
  now: Date;
  large?: boolean;
  onMark: (keys: string[], taken: boolean) => void;
}

/** Medicines without fixed times, recorded when they are taken. */
export function AsNeeded({ medicines, ...props }: Props & { medicines: Medicine[] }) {
  const list = medicines.filter((m) => m.asNeeded);
  if (list.length === 0) return null;
  return (
    <>
      <Text variant={props.large ? 'headlineSmall' : 'titleMedium'} style={{ fontWeight: '700' }}>需要時才吃的藥</Text>
      {list.map((m) => <AsNeededCard key={m.id} medicine={m} {...props} />)}
    </>
  );
}
