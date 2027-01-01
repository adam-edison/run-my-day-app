import { expect, vi } from 'vitest';

import { toCatalogOf } from '../music-queue/kitchen';
import { toTestPlaylist, toTestTrack } from '../playlist/test-playlist';
import { readMusic, startMusicPlayer, toRun } from './started-player';

const calm = toTestPlaylist('Calm', [toTestTrack('Slow Kettle')]);
const focus = toTestPlaylist('Focus', [toTestTrack('Second Cup')]);
const catalog = toCatalogOf('Slow Kettle', 'Second Cup');
export const calmLayer = { key: 'calm', music: { type: 'playlist' as const, playlistId: calm.id } };
export const focusLayer = {
  key: 'focus',
  music: { type: 'playlist' as const, playlistId: focus.id },
};

export async function startCalm() {
  const player = await startMusicPlayer({ catalog, playlists: [calm, focus] });
  player.actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
  await vi.waitFor(() => expect(readMusic(player.actor).title).toBe('Slow Kettle'));
  player.report({ type: 'soundPlaying' });
  return player;
}
