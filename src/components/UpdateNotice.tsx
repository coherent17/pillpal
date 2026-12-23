import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { ActivityIndicator, Text, useTheme } from 'react-native-paper';

import { checkForUpdate, installsInApp, installUpdate, type UpdateInfo } from '../lib/update';
import { BigButton, styles } from './ui';
import { Card } from './Card';

type Phase = 'idle' | 'busy' | 'installer' | 'failed';

/** Tells the user a newer version exists and, where the phone allows it, installs it from here. */
export function UpdateNotice({ large }: { large?: boolean }) {
  const { colors } = useTheme();
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [hidden, setHidden] = useState(false);
  const lastCheck = useRef(0);

  useEffect(() => {
    const look = () => {
      // A page left open is looked at again when it comes back to the front, but not every few seconds.
      if (Date.now() - lastCheck.current < 120_000) return;
      lastCheck.current = Date.now();
      checkForUpdate().then((found) => found && setUpdate(found));
    };
    look();
    const app = AppState.addEventListener('change', (state) => state === 'active' && look());
    return () => app.remove();
  }, []);

  if (!update || hidden) return null;
  const web = Platform.OS === 'web';
  const android = Platform.OS === 'android';

  async function install() {
    setPhase('busy');
    try {
      setPhase((await installUpdate(update!)) === 'installer' ? 'installer' : 'idle');
    } catch {
      setPhase('failed');
    }
  }

  return (
    <Card mode="contained" style={{ backgroundColor: colors.primaryContainer }}>
      <Card.Content style={styles.stack}>
        <Text variant={large ? 'headlineSmall' : 'titleLarge'} style={{ color: colors.onPrimaryContainer }}>
          🎉 有新版本{web ? '' : ` ${update.version}`}
        </Text>
        {phase === 'busy' && (
          <>
            <ActivityIndicator accessibilityLabel="下載中" />
            <Text variant="bodyLarge">下載中，檔案約 80 MB，請保持網路連線。</Text>
          </>
        )}
        {phase === 'installer' && (
          <Text variant="bodyLarge">請在跳出的畫面按「安裝」。第一次可能要先允許 PillPal 安裝應用程式。您的資料不會消失。</Text>
        )}
        {phase === 'failed' && (
          <Text accessibilityRole="alert" variant="bodyLarge" style={{ color: colors.error }}>無法自動更新，請改用下面的按鈕到網頁下載。</Text>
        )}
        {phase === 'idle' && (
          <Text variant="bodyLarge">{web ? '按下去就會更新，您的資料不會消失。' : android ? '按下去就會下載並安裝，您的資料不會消失。' : '到下載頁面取得新版本。'}</Text>
        )}
        {phase !== 'busy' && phase !== 'installer' && (
          <BigButton icon={installsInApp ? 'download' : 'open-in-new'} onPress={install}>
            {installsInApp ? '立即更新' : '前往下載'}
          </BigButton>
        )}
        {phase === 'failed' && (
          <BigButton mode="outlined" icon="open-in-new" onPress={() => Linking.openURL(update.page).catch(() => {})}>到網頁下載</BigButton>
        )}
        {phase !== 'busy' && <BigButton mode="text" onPress={() => setHidden(true)}>稍後再說</BigButton>}
      </Card.Content>
    </Card>
  );
}
