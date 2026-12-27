import type { MediaButtonName, RunNotification } from '@run-my-day/core/media-buttons';

import type { MediaSessionInterface } from '../media-buttons.domain';
import { toQuietSound } from '../quiet-sound.helpers';

const sessionActions: Record<MediaButtonName, MediaSessionAction[]> = {
  playPause: ['play', 'pause'],
  nextTrack: ['nexttrack'],
  previousTrack: ['previoustrack'],
  fastForward: ['seekforward'],
  rewind: ['seekbackward'],
};

const pressEvents = ['click', 'keydown'];

export class MediaSessionClient implements MediaSessionInterface {
  private onPress: ((button: MediaButtonName) => void) | null = null;

  start(onPress: (button: MediaButtonName) => void): () => void {
    if (!('mediaSession' in navigator)) {
      return () => undefined;
    }

    this.onPress = onPress;
    const sound = createLoopingSound();
    const run = new AbortController();
    void playSound(sound, run.signal);

    return () => {
      run.abort();
      removeSound(sound);
      this.onPress = null;
      this.offerButtons([]);
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
      navigator.mediaSession.setPositionState();
    };
  }

  offerButtons(buttons: MediaButtonName[]): void {
    if (!('mediaSession' in navigator)) {
      return;
    }

    for (const [name, actions] of Object.entries(sessionActions)) {
      const button = name as MediaButtonName;
      const handler = buttons.includes(button) ? () => this.onPress?.(button) : null;
      actions.forEach(action => navigator.mediaSession.setActionHandler(action, handler));
    }
  }

  show({ title, text, lengthSeconds, playedSeconds }: RunNotification): void {
    if (!('mediaSession' in navigator)) {
      return;
    }

    navigator.mediaSession.metadata = new MediaMetadata({ title, artist: text });
    navigator.mediaSession.playbackState = 'playing';
    navigator.mediaSession.setPositionState({ duration: lengthSeconds, position: playedSeconds });
  }
}

function createLoopingSound(): HTMLAudioElement {
  const quietSound = toQuietSound();
  const address = URL.createObjectURL(quietSound);
  const sound = new Audio(address);
  sound.loop = true;
  return sound;
}

function removeSound(sound: HTMLAudioElement): void {
  const address = sound.src;
  sound.pause();
  sound.removeAttribute('src');
  sound.load();
  URL.revokeObjectURL(address);
}

async function playSound(sound: HTMLAudioElement, run: AbortSignal): Promise<void> {
  try {
    await sound.play();
  } catch {
    if (!run.aborted) {
      playAtNextPress(sound, run);
    }
  }
}

function playAtNextPress(sound: HTMLAudioElement, run: AbortSignal): void {
  const press = new AbortController();
  const signal = AbortSignal.any([run, press.signal]);
  const options = { capture: true, signal };
  pressEvents.forEach(name =>
    document.addEventListener(
      name,
      () => {
        press.abort();
        void playSound(sound, run);
      },
      options
    )
  );
}
