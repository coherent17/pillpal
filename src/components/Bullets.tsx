import { useState } from 'react';
import { Linking, View } from 'react-native';
import { Text } from 'react-native-paper';

import { BigButton } from './ui';

/** A titled list that shows a few points first. English text can be sent to Google Translate. */
export function Bullets({ title, points, limit = 4, translate }: {
  title: string;
  points: string[];
  limit?: number;
  translate?: boolean;
}) {
  const [all, setAll] = useState(false);
  if (points.length === 0) return null;
  const openTranslation = () =>
    Linking.openURL(`https://translate.google.com/?sl=en&tl=zh-TW&op=translate&text=${encodeURIComponent(points.join('\n').slice(0, 1500))}`);

  return (
    <View style={{ gap: 8 }}>
      <Text variant="titleLarge">{title}</Text>
      {(all ? points : points.slice(0, limit)).map((point, index) => (
        <View key={index} style={{ flexDirection: 'row', gap: 8 }}>
          <Text variant="bodyLarge">•</Text>
          <Text variant="bodyLarge" style={{ flex: 1 }}>{point.length > 300 ? `${point.slice(0, 300)}…` : point}</Text>
        </View>
      ))}
      {points.length > limit && (
        <BigButton mode="text" icon={all ? 'chevron-up' : 'chevron-down'} onPress={() => setAll(!all)}>
          {all ? '收合' : `顯示全部（${points.length} 點）`}
        </BigButton>
      )}
      {translate && <BigButton mode="outlined" icon="translate" onPress={openTranslation}>用 Google 翻譯成中文</BigButton>}
    </View>
  );
}
