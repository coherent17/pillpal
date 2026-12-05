import { useEffect, useRef } from 'react';

import { playVoice } from '../lib/voicePlayer';
import { BigButton } from './ui';

/** While a dose is waiting, plays the family's message once and offers to play it again. */
export function VoiceReminder({ voice, due }: { voice?: string; /** The times now waiting, or empty. */ due: string }) {
  const played = useRef('');

  useEffect(() => {
    if (!voice || !due || played.current === due) return;
    played.current = due;
    playVoice(voice);
  }, [voice, due]);

  if (!voice || !due) return null;
  return <BigButton mode="contained" buttonColor="#8e3b76" icon="account-voice" onPress={() => playVoice(voice)}>聽家人的提醒</BigButton>;
}
