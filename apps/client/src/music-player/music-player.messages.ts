import type { FixedMusicMessage, MusicMessage } from '@run-my-day/core/music-player';

const MUSIC_MESSAGES: Record<FixedMusicMessage, string> = {
  emptyPlaylist: 'This playlist has no tracks.',
  noMusic: 'This device has no music yet. Add a music folder and scan it.',
  noFiles: 'None of the tracks of this playlist are on this device.',
  noFilesFromHere: 'This track and the tracks after it are not on this device.',
  catalogUnread: 'The app could not open your library. Try again.',
  playlistUnread: 'The app could not open the playlist of this routine or step.',
  runPlaying: "You can't play music from the library while a routine is running.",
  nothingPlays: 'None of these tracks can be played.',
  noAccess: 'Run My Day needs access to your music folder. Press play again, and allow it.',
};

export function toMusicMessageText(message: MusicMessage): string {
  if (typeof message === 'string') {
    return MUSIC_MESSAGES[message];
  }

  const reason = `"${message.title}" can't play, because its file is not on this device.`;
  return `${reason} If you moved or renamed the file, scan your music folders.`;
}
