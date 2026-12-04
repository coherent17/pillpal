import { View } from 'react-native';
import { Card, Text } from 'react-native-paper';

import { WATER_GOAL } from '../lib/daily';
import { successFeedback, tapFeedback } from '../lib/haptics';
import { PressableScale } from './PressableScale';
import { BigButton } from './ui';

/** Tap a glass to drink it. */
export function WaterCard({ cups, onChange }: { cups: number; onChange: (change: number) => void }) {
  function drink() {
    if (cups + 1 === WATER_GOAL) successFeedback();
    else tapFeedback();
    onChange(1);
  }
  return (
    <Card style={{ backgroundColor: '#e3f2fd' }}>
      <Card.Content style={{ gap: 10 }}>
        <Text variant="titleLarge" style={{ color: '#0d3c61' }}>喝水小幫手　{cups} / {WATER_GOAL} 杯</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
          {Array.from({ length: WATER_GOAL }, (_, i) => (
            <PressableScale key={i} accessibilityLabel={i < cups ? `第 ${i + 1} 杯已喝` : `喝第 ${cups + 1} 杯`} onPress={i < cups ? tapFeedback : drink}>
              <Text style={{ fontSize: 38, lineHeight: 48, opacity: i < cups ? 1 : 0.25 }}>{i < cups ? '🥛' : '🥤'}</Text>
            </PressableScale>
          ))}
        </View>
        <Text variant="titleMedium" style={{ color: '#0d3c61' }}>
          {cups >= WATER_GOAL ? '喝飽飽，膀胱：收到！🚽' : cups >= 4 ? '一半了，小藥丸幫您拍拍手 👏' : '點一下杯子，記一杯水。'}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <BigButton icon="plus" onPress={drink}>喝一杯</BigButton>
          {cups > 0 && <BigButton mode="text" onPress={() => onChange(-1)}>減一杯</BigButton>}
        </View>
        <Text variant="bodySmall" style={{ color: '#0d3c61' }}>有心臟或腎臟疾病者，喝水量請依醫師指示。</Text>
      </Card.Content>
    </Card>
  );
}
