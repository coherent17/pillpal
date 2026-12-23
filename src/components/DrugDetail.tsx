import { Modal, ScrollView, View } from 'react-native';
import { Appbar, Text, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { imageUrl, indicationPoints, ingredientNames, pillColor, pillShape, type TwDrug } from '../lib/twdrugs';
import { speak } from '../lib/speech';
import type { Medicine } from '../lib/types';
import { Bullets } from './Bullets';
import { Badge, DrugPhoto } from './DrugCard';
import { SideEffects } from './SideEffects';
import { BigButton, styles } from './ui';
import { Card } from './Card';

function Row({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Text variant="titleMedium" style={{ width: 80 }}>{label}</Text>
      <Text variant="bodyLarge" style={{ flex: 1 }}>{value}</Text>
    </View>
  );
}

export function DrugDetail({ drug, onClose, onAdd }: {
  drug: TwDrug;
  onClose: () => void;
  onAdd: (prefill: Partial<Medicine>) => void;
}) {
  const { colors } = useTheme();
  const add = () =>
    onAdd({ name: drug.zh || drug.en || '', color: pillColor(drug), shape: pillShape(drug), photoUri: imageUrl(drug), notes: drug.use ?? '' });

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
        <Appbar.Header elevated>
          <Appbar.BackAction accessibilityLabel="返回" onPress={onClose} />
          <Appbar.Content title="藥品資料" />
        </Appbar.Header>
        <ScrollView contentContainerStyle={[styles.stack, { padding: 16, width: '100%', maxWidth: 640, alignSelf: 'center' }]}>
          <DrugPhoto key={drug.id} drug={drug} large />
          <View style={{ gap: 6 }}>
            <Text variant="headlineSmall">{drug.zh}</Text>
            <Text variant="bodyLarge">{drug.en}</Text>
            <Badge drug={drug} />
          </View>
          <BigButton icon="plus" onPress={add}>加到我的藥</BigButton>
          {!!drug.use && (
            <BigButton mode="outlined" icon="volume-high" onPress={() => speak(`${drug.zh}。適應症：${drug.use}`)}>唸出用途</BigButton>
          )}
          <Card><Card.Content><Bullets title="適應症（用途）" points={indicationPoints(drug.use)} limit={6} /></Card.Content></Card>
          <Card>
            <Card.Content style={{ gap: 8 }}>
              <Text variant="titleLarge">基本資料</Text>
              <Row label="顏色" value={drug.colors?.join('、')} />
              <Row label="形狀" value={drug.shapes?.join('、')} />
              <Row label="刻字" value={drug.mark} />
              <Row label="劑型" value={drug.form} />
              <Row label="成分" value={ingredientNames(drug).join('、')} />
              <Row label="類別" value={drug.cat} />
              <Row label="許可證" value={drug.id} />
            </Card.Content>
          </Card>
          <Card><Card.Content><SideEffects ingredients={ingredientNames(drug)} /></Card.Content></Card>
          <Text variant="bodyMedium">本資料僅供參考，用藥前請諮詢醫師或藥師。</Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
