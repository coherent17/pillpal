import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Text, useTheme } from 'react-native-paper';

import { categoryLabel, imageUrl, type TwDrug } from '../lib/twdrugs';
import { styles } from './ui';
import { Card } from './Card';

export function DrugPhoto({ drug, large }: { drug: TwDrug; large?: boolean }) {
  const uri = imageUrl(drug);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const size = large ? local.large : local.small;
  if (!uri || failed) {
    return (
      <View style={[size, local.frame, styles.center]}>
        <MaterialCommunityIcons name="image-off-outline" size={32} color="#777" />
        <Text variant="labelSmall">{uri ? '照片載入失敗' : '無照片'}</Text>
      </View>
    );
  }
  return (
    <View style={[size, local.frame, styles.center]}>
      {!ready && <ActivityIndicator style={StyleSheet.absoluteFill} />}
      <Image
        accessibilityLabel={`${drug.zh}外觀照片`}
        source={{ uri }}
        contentFit="contain"
        cachePolicy="disk"
        recyclingKey={drug.id}
        onLoad={() => setReady(true)}
        onError={() => setFailed(true)}
        style={{ width: '100%', height: '100%' }}
      />
    </View>
  );
}

export function Badge({ drug }: { drug: TwDrug }) {
  const { colors } = useTheme();
  const label = categoryLabel(drug);
  const prescription = label === '處方藥';
  return (
    <Text
      variant="labelLarge"
      style={[local.badge, { backgroundColor: prescription ? colors.errorContainer : colors.primaryContainer }]}
    >
      {label}
    </Text>
  );
}

/** A short summary; the full information is on the detail page. */
export function DrugCard({ drug, onPress }: { drug: TwDrug; onPress: () => void }) {
  return (
    <Card onPress={onPress} accessibilityLabel={`查看${drug.zh}`}>
      <Card.Content style={styles.summary}>
        <DrugPhoto drug={drug} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="titleMedium" numberOfLines={2}>{drug.zh || drug.en}</Text>
          <Text variant="bodySmall" numberOfLines={1}>{drug.en}</Text>
          {!!drug.use && <Text variant="bodyMedium" numberOfLines={2}>{drug.use}</Text>}
          <Badge drug={drug} />
        </View>
        <MaterialCommunityIcons name="chevron-right" size={28} color="#555" />
      </Card.Content>
    </Card>
  );
}

const local = StyleSheet.create({
  small: { width: 84, height: 84 },
  large: { width: '100%', height: 220 },
  frame: { overflow: 'hidden', borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
});
