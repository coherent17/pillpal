import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Text, useTheme } from 'react-native-paper';

import { isIosHomeScreenApp } from '../lib/platform';
import { Card } from './Card';
import { BigButton, styles } from './ui';

const SEEN = 'pillpal:icon-notice-v2';

/** The icon on an iPhone Home Screen never updates by itself, so people are told how to get the new one. */
export function IconNotice({ onSteps }: { onSteps: () => void }) {
  const { colors } = useTheme();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (isIosHomeScreenApp()) AsyncStorage.getItem(SEEN).then((seen) => !seen && setShow(true)).catch(() => {});
  }, []);

  if (!show) return null;
  const hide = () => {
    setShow(false);
    AsyncStorage.setItem(SEEN, '1').catch(() => {});
  };
  return (
    <Card mode="contained" style={{ backgroundColor: colors.primaryContainer }}>
      <Card.Content style={styles.stack}>
        <Text variant="titleLarge" style={{ color: colors.onPrimaryContainer }}>🎨 有新的圖示了</Text>
        <Text variant="bodyLarge">iPhone 主畫面上的圖示不會自動更新。想換成新圖示，要先備份資料，再重新加入主畫面，約 2 分鐘。不換也完全不影響使用。</Text>
        <BigButton icon="format-list-numbered" onPress={() => { hide(); onSteps(); }}>看步驟</BigButton>
        <BigButton mode="text" onPress={hide}>不用了</BigButton>
      </Card.Content>
    </Card>
  );
}
