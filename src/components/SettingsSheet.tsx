import { useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { Appbar, SegmentedButtons, Switch, Text, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { canCopyBackup, copyBackupText, pickBackupFile, readBackupText, saveBackupFile } from '../lib/backupFile';
import type { Settings, TextSize } from '../lib/settings';
import type { Data } from '../lib/storage';
import { BigButton, ChoiceChip, styles } from './ui';
import { VoiceRecorder } from './VoiceRecorder';
import { Card } from './Card';
import { IconSteps } from './IconSteps';

const SIZES: { value: TextSize; label: string }[] = [
  { value: 'normal', label: '標準' },
  { value: 'large', label: '大' },
  { value: 'huge', label: '特大' },
];

export function SettingsSheet({ settings, data, initialTab = 'display', onChange, onRestore, onClose }: {
  initialTab?: 'display' | 'reminders' | 'data';
  settings: Settings;
  data: Data;
  onChange: (settings: Settings) => void;
  onRestore: (data: Data) => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const [pending, setPending] = useState<Data | null>(null);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<'display' | 'reminders' | 'data'>(initialTab);

  async function attempt(action: () => Promise<void>) {
    try {
      setMessage('');
      await action();
    } catch (e) {
      setMessage(e instanceof Error && e.message ? e.message : '操作失敗。');
    }
  }

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
        <Appbar.Header elevated>
          <Appbar.BackAction accessibilityLabel="返回" onPress={onClose} />
          <Appbar.Content title="設定" />
        </Appbar.Header>
        <ScrollView contentContainerStyle={[styles.stack, { padding: 16, width: '100%', maxWidth: 640, alignSelf: 'center' }]}>
          <SegmentedButtons
            value={tab}
            onValueChange={(value) => setTab(value as 'display' | 'reminders' | 'data')}
            buttons={[{ value: 'display', label: '顯示' }, { value: 'reminders', label: '提醒' }, { value: 'data', label: '資料' }]}
          />
          {tab === 'display' && (
            <>
          <Card>
            <Card.Content style={styles.stack}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <Text variant="titleLarge" style={{ flex: 1 }}>簡易模式</Text>
                <Switch accessibilityLabel="簡易模式" value={settings.easy} onValueChange={(easy) => onChange({ ...settings, easy })} />
              </View>
              <Text variant="bodyLarge">首頁一次只顯示一種藥，字和按鈕都放大。</Text>
            </Card.Content>
          </Card>
          <Card>
            <Card.Content style={styles.stack}>
              <Text variant="titleLarge">文字大小</Text>
              <View style={styles.row}>
                {SIZES.map((s) => (
                  <ChoiceChip key={s.value} label={s.label} selected={settings.textSize === s.value} onPress={() => onChange({ ...settings, textSize: s.value })} />
                ))}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text variant="titleMedium">高對比顯示</Text>
                <Switch accessibilityLabel="高對比顯示" value={settings.highContrast} onValueChange={(highContrast) => onChange({ ...settings, highContrast })} />
              </View>
            </Card.Content>
          </Card>
            </>
          )}
          {tab === 'reminders' && (
            <>
          <Card>
            <Card.Content style={styles.stack}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <Text variant="titleLarge" style={{ flex: 1 }}>沒吃再提醒一次</Text>
                <Switch accessibilityLabel="沒吃再提醒一次" value={settings.followUp} onValueChange={(followUp) => onChange({ ...settings, followUp })} />
              </View>
              <Text variant="bodyLarge">30 分鐘後還沒按「我吃了」就再提醒。網頁版要開著頁面才會提醒。</Text>
            </Card.Content>
          </Card>
          <VoiceRecorder voice={settings.voice} onChange={(voice) => onChange({ ...settings, voice })} />
            </>
          )}
          {tab === 'data' && (
            <>
          <Card>
            <Card.Content style={styles.stack}>
              <Text variant="titleLarge">備份與還原</Text>
              <Text variant="bodyLarge">換手機或清除瀏覽器資料前，請先備份。備份檔含有您的用藥資料，請妥善保管。</Text>
              <BigButton icon="download" onPress={() => attempt(() => saveBackupFile(data))}>備份我的資料</BigButton>
              <BigButton mode="outlined" icon="upload" onPress={() => attempt(async () => setPending(await pickBackupFile()))}>從備份檔還原</BigButton>
              {canCopyBackup && (
                <>
                  <BigButton mode="contained-tonal" icon="content-copy" onPress={() => attempt(async () => { await copyBackupText(data); setCopied(true); })}>複製備份到剪貼簿</BigButton>
                  {copied && <Text variant="titleMedium" style={{ color: colors.primary }}>已複製。到還原之前，請不要複製其他東西。</Text>}
                  <BigButton mode="contained-tonal" icon="content-paste" onPress={() => attempt(async () => { setCopied(false); setPending(await readBackupText()); })}>從剪貼簿還原</BigButton>
                </>
              )}
              {pending && (
                <>
                  <Text variant="titleMedium" style={{ color: colors.error }}>
                    備份檔有 {pending.medicines.length} 種藥。還原會取代目前的 {data.medicines.length} 種藥和服藥紀錄。
                  </Text>
                  <BigButton buttonColor={colors.error} textColor={colors.onError} onPress={() => { onRestore(pending); setPending(null); }}>確定還原</BigButton>
                  <BigButton mode="text" onPress={() => setPending(null)}>取消</BigButton>
                </>
              )}
              {!!message && <Text accessibilityRole="alert" variant="titleMedium" style={{ color: colors.error }}>{message}</Text>}
            </Card.Content>
          </Card>
              <IconSteps />
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
