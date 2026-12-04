import { View } from 'react-native';
import { Card, Text, useTheme } from 'react-native-paper';

import { badges, OUTFITS, type Outfit } from '../lib/badges';
import { tapFeedback } from '../lib/haptics';
import type { Data } from '../lib/storage';
import { MascotFigure } from './Mascot';
import { PressableScale } from './PressableScale';
import { ChoiceChip, styles } from './ui';
import { useState } from 'react';

/** Badges to collect, and a wardrobe for the mascot. */
export function Achievements({ data, now, outfit, onOutfit }: {
  data: Data;
  now: Date;
  outfit: Outfit;
  onOutfit: (outfit: Outfit) => void;
}) {
  const { colors } = useTheme();
  const list = badges(data, now);
  const [picked, setPicked] = useState(list[0].id);
  const badge = list.find((b) => b.id === picked) ?? list[0];
  const unlocked: Outfit[] = ['none', ...list.flatMap((b) => (b.earned && b.unlocks ? [b.unlocks] : []))];

  return (
    <Card>
      <Card.Content style={styles.stack}>
        <Text variant="titleLarge">成就與衣櫥　{list.filter((b) => b.earned).length} / {list.length}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {list.map((b) => (
            <PressableScale
              key={b.id}
              accessibilityLabel={`${b.name}，${b.earned ? '已獲得' : '尚未獲得'}`}
              onPress={() => { tapFeedback(); setPicked(b.id); }}
              style={{ width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', borderWidth: picked === b.id ? 3 : 1, borderColor: colors.primary, backgroundColor: b.earned ? '#fff3cd' : '#e6e6e6' }}
            >
              <Text style={{ fontSize: 28, lineHeight: 36, opacity: b.earned ? 1 : 0.3 }}>{b.emoji}</Text>
            </PressableScale>
          ))}
        </View>
        <Text variant="bodyLarge">
          {badge.name}：{badge.earned ? '已獲得！' : badge.hint}
          {badge.unlocks ? `（解鎖${OUTFITS[badge.unlocks]}）` : ''}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ backgroundColor: colors.primaryContainer, borderRadius: 20, padding: 10 }}>
            <MascotFigure mood="happy" width={84} outfit={outfit} />
          </View>
          <View style={[styles.row, { flex: 1 }]}>
            {unlocked.map((o) => <ChoiceChip key={o} label={OUTFITS[o]} selected={outfit === o} onPress={() => onOutfit(o)} />)}
          </View>
        </View>
      </Card.Content>
    </Card>
  );
}
