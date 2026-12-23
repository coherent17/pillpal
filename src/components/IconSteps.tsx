import { Text, useTheme } from 'react-native-paper';

import { isIosHomeScreenApp } from '../lib/platform';
import { Card } from './Card';
import { styles } from './ui';

/** How to get the new icon on an iPhone. Shown only inside the Home Screen web app. */
export function IconSteps() {
  const { colors } = useTheme();
  if (!isIosHomeScreenApp()) return null;
  return (
    <Card>
      <Card.Content style={styles.stack}>
        <Text variant="titleLarge">換新的主畫面圖示</Text>
        <Text variant="bodyLarge">1. 先按上面的「複製備份到剪貼簿」。（也可以按「備份我的資料」存成檔案。）</Text>
        <Text variant="bodyLarge">2. 回到主畫面，長按 PillPal 圖示，選「移除 App」。</Text>
        <Text variant="bodyLarge">3. 用 Safari 打開 coherent17.github.io/pillpal，按分享，選「加入主畫面」。</Text>
        <Text variant="bodyLarge">4. 打開新的 PillPal，到 設定 → 資料 → 按「從剪貼簿還原」，再按「確定還原」。</Text>
        <Text accessibilityRole="alert" variant="titleMedium" style={{ color: colors.error }}>第 1 步完成前，請不要移除圖示，否則資料會消失。複製之後到還原之前，請不要複製其他東西。</Text>
      </Card.Content>
    </Card>
  );
}
