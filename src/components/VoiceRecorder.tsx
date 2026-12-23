import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Text, useTheme } from 'react-native-paper';

import { forgetVoice, keepVoice } from '../lib/voice';
import { playVoice } from '../lib/voicePlayer';
import { BigButton, styles } from './ui';
import { Card } from './Card';

const MAX_SECONDS = 15;

/** Records a short message from family, played when it is time for medicine. */
export function VoiceRecorder({ voice, onChange }: { voice?: string; onChange: (voice?: string) => void }) {
  const { colors } = useTheme();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);
  const [message, setMessage] = useState('');
  const active = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The latest callback, since recording finishes some seconds after it starts.
  const change = useRef(onChange);
  change.current = onChange;

  async function finish(save: boolean) {
    if (!active.current) return;
    active.current = false;
    clearTimeout(timer.current);
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (!save) return;
      setRecording(false);
      if (!recorder.uri) throw new Error();
      const stored = await keepVoice(recorder.uri);
      if (voice) forgetVoice(voice);
      change.current(stored);
    } catch {
      if (save) {
        setRecording(false);
        setMessage('無法儲存錄音，請再試一次。');
      }
    }
  }

  // Leaving the page stops the microphone.
  const leave = useRef(finish);
  leave.current = finish;
  useEffect(() => () => void leave.current(false), []);

  async function start() {
    try {
      setMessage('');
      if (!(await requestRecordingPermissionsAsync()).granted) return setMessage('需要麥克風權限才能錄音。');
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      active.current = true;
      setRecording(true);
      timer.current = setTimeout(() => leave.current(true), MAX_SECONDS * 1000);
    } catch {
      setMessage('無法錄音，請確認麥克風。');
    }
  }

  return (
    <Card>
      <Card.Content style={styles.stack}>
        <Text variant="titleLarge">家人的聲音</Text>
        <Text variant="bodyLarge">
          請家人錄一句話，例如「阿公，吃藥囉！」。到了吃藥時間打開 App 就能聽到。最長 {MAX_SECONDS} 秒，只存在這台裝置，不包含在備份裡。
        </Text>
        {recording ? (
          <BigButton icon="stop" buttonColor={colors.error} onPress={() => finish(true)}>錄音中…按這裡完成</BigButton>
        ) : (
          <BigButton icon="microphone" onPress={start}>{voice ? '重新錄音' : '開始錄音'}</BigButton>
        )}
        {voice && !recording && (
          <>
            <BigButton mode="contained-tonal" icon="play" onPress={() => playVoice(voice)}>試聽</BigButton>
            <BigButton mode="text" icon="delete" textColor={colors.error} onPress={() => { forgetVoice(voice); change.current(undefined); }}>刪除錄音</BigButton>
          </>
        )}
        {!!message && <Text accessibilityRole="alert" variant="titleMedium" style={{ color: colors.error }}>{message}</Text>}
      </Card.Content>
    </Card>
  );
}
