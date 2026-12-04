import { useRef, useState } from 'react';
import { View } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';

import { reportedReactions, searchDrugs, toPoints, type DrugInfo } from '../lib/openfda';
import { reactionLabel } from '../lib/zh';
import { Bullets } from './Bullets';
import { ChoiceChip, styles } from './ui';

interface Info {
  label?: DrugInfo;
  reactions: { term: string; count: number }[];
}

/** US side effect information for one ingredient at a time. */
export function SideEffects({ ingredients }: { ingredients: string[] }) {
  const [selected, setSelected] = useState('');
  const [info, setInfo] = useState<Info | null>(null);
  const [error, setError] = useState('');
  const latest = useRef(0);

  async function load(name: string) {
    const request = ++latest.current;
    setSelected(name);
    setInfo(null);
    setError('');
    try {
      const [labels, reactions] = await Promise.all([searchDrugs('name', name), reportedReactions(name)]);
      const label = labels.find((l) => l.sideEffects) ?? labels[0];
      if (request === latest.current) setInfo({ label, reactions });
    } catch (e) {
      if (request === latest.current) setError(e instanceof Error && e.message ? e.message : '查詢失敗。');
    }
  }

  if (ingredients.length === 0) return null;

  return (
    <View style={styles.stack}>
      <Text variant="titleLarge">副作用查詢（美國 FDA 資料）</Text>
      <Text variant="bodyMedium">請點選一個成分：</Text>
      <View style={styles.row}>
        {ingredients.map((name) => (
          <ChoiceChip key={name} label={name} selected={selected === name} onPress={() => load(name)} />
        ))}
      </View>
      {!!selected && !info && !error && <ActivityIndicator size="large" />}
      {!!error && <Text accessibilityRole="alert" variant="titleMedium">{error}</Text>}
      {info && !info.label && info.reactions.length === 0 && <Text variant="bodyLarge">查不到這個成分的資料。</Text>}
      {info && info.reactions.length > 0 && (
        <Bullets
          key={`r-${selected}`}
          title="最常被通報的反應"
          limit={5}
          points={info.reactions.map((r) => `${reactionLabel(r.term)}：${r.count} 件`)}
        />
      )}
      {info && info.reactions.length > 0 && <Text variant="bodyMedium">通報不代表一定是由此藥引起。</Text>}
      {info?.label && <Bullets key={`s-${selected}`} title="仿單副作用（英文）" points={toPoints(info.label.sideEffects)} translate />}
      {info?.label && <Bullets key={`w-${selected}`} title="仿單警語（英文）" points={toPoints(info.label.warnings)} limit={3} translate />}
    </View>
  );
}
