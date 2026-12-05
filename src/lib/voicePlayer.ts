import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

import { voiceSource } from './voice';

let player: AudioPlayer | undefined;

/** Plays the saved recording from the start. Browsers may refuse until the user has touched the page. */
export function playVoice(stored: string): void {
  try {
    player?.remove();
    player = createAudioPlayer(voiceSource(stored));
    player.play();
  } catch {
    // The button stays on screen, so the user can try again.
  }
}
