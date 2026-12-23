import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';

import { loadTwDrugs } from '../lib/twdata';
import { searchByName, type TwData, type TwDrug } from '../lib/twdrugs';
import { useDebounced } from '../lib/useDebounced';
import { Badge, DrugPhoto } from './DrugCard';
import { styles } from './ui';
import { Card } from './Card';

const SHOWN = 4;

/** Drugs matching what is being typed as a name, so the right one can be picked instead of described. */
export function DrugSuggestions({ term, onPick }: { term: string; onPick: (drug: TwDrug) => void }) {
  const [data, setData] = useState<TwData>();
  const [error, setError] = useState('');
  const query = useDebounced(term).trim();

  // Starts when the user begins typing, so the list is usually ready by the time they pause.
  useEffect(() => {
    loadTwDrugs().then(setData).catch((e: Error) => setError(e.message));
  }, []);

  const found = useMemo(() => (data && query.length >= 2 ? searchByName(data.drugs, query) : []), [data, query]);
  if (term.trim().length < 2) return null;

  return (
    <View style={styles.stack}>
      {!data && !error && <ActivityIndicator accessibilityLabel="查詢中" />}
      {!!error && <Text variant="bodyLarge">{error}不影響使用，您也可以自己輸入。</Text>}
      {data && query === term.trim() && found.length === 0 && <Text variant="bodyLarge">資料庫裡找不到這個名字，您可以自己輸入或選擇外觀。</Text>}
      {found.slice(0, SHOWN).map((drug) => (
        <Card key={drug.id} onPress={() => onPick(drug)} accessibilityLabel={`選擇${drug.zh || drug.en}`}>
          <Card.Content style={styles.summary}>
            <DrugPhoto drug={drug} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text variant="titleMedium" numberOfLines={2}>{drug.zh || drug.en}</Text>
              {!!drug.en && <Text variant="bodySmall" numberOfLines={1}>{drug.en}</Text>}
              <Badge drug={drug} />
            </View>
          </Card.Content>
        </Card>
      ))}
      {found.length > 0 && (
        <Text variant="bodyMedium">
          點選一個，會自動填入名稱、顏色、形狀和照片。資料僅供辨識參考，請以藥袋或藥師為準。
        </Text>
      )}
    </View>
  );
}
