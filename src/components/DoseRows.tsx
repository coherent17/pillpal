import { View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';

import { mixedMeals, type Dose } from '../lib/schedule';
import { COLOR_LABELS, SHAPE_LABELS } from '../lib/zh';
import { SUCCESS } from '../theme';
import { PillAvatar, styles } from './ui';

/** The medicines due at one time, one per row. The circle records a single one, for taking them separately. */
export function DoseRows({ doses, large, onMark }: {
  doses: Dose[];
  large?: boolean;
  onMark: (keys: string[], taken: boolean) => void;
}) {
  const { colors } = useTheme();
  return (
    <View>
      {doses.map(({ key, medicine, status }, index) => {
        const taken = status === 'taken';
        const detail = [medicine.dose, medicine.meal].filter(Boolean).join(' · ');
        return (
          <View key={key} style={[styles.summary, { gap: 12, paddingVertical: 8, borderTopWidth: index ? 1 : 0, borderColor: colors.surfaceVariant }]}>
            <PillAvatar medicine={medicine} />
            <View style={{ flex: 1 }}>
              <Text variant={large ? 'headlineSmall' : 'titleLarge'} style={{ fontWeight: '700', color: taken ? SUCCESS : colors.onSurface }}>
                {medicine.name}
              </Text>
              {!!detail && <Text variant={large ? 'titleLarge' : 'bodyLarge'}>{detail}</Text>}
              {!large && <Text variant="bodyMedium">{COLOR_LABELS[medicine.color]} · {SHAPE_LABELS[medicine.shape]}</Text>}
            </View>
            <IconButton
              icon={taken ? 'check-circle' : 'circle-outline'}
              iconColor={taken ? SUCCESS : colors.outline}
              size={36}
              style={{ margin: 0 }}
              accessibilityLabel={`${medicine.name}：${taken ? '取消已吃' : '只記錄這一種'}`}
              onPress={() => onMark([key], !taken)}
            />
          </View>
        );
      })}
      {mixedMeals(doses) && (
        <Text accessibilityRole="alert" variant={large ? 'titleLarge' : 'titleMedium'} style={{ color: colors.error, paddingTop: 8 }}>
          ⚠️ 有飯前和飯後的藥，請依指示分開吃。
        </Text>
      )}
    </View>
  );
}
