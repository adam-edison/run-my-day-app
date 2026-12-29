import type { MusicMessage } from '@run-my-day/core/music-player';

const MUSIC_MESSAGES: Record<MusicMessage, string> = {
  emptyPlaylist: 'This playlist has no tracks.',
  noFiles: 'This device has no music yet. Add a music folder and scan it.',
  catalogUnread: 'The app could not open your library. Try again.',
  nothingPlays: 'None of these tracks can be played.',
  noAccess: 'Run My Day needs access to your music folder. Press play again, and allow it.',
};

export function toMusicMessageText(message: MusicMessage): string {
  return MUSIC_MESSAGES[message];
}
