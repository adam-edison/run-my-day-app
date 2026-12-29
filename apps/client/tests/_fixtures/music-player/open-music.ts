import { act, screen, userEvent, within } from '@testing-library/react-native';
import type { SoundReport } from '@run-my-day/core/music-player';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { MusicSoundFake } from '../../_fakes/music-player/music-sound.fake';
import { MusicStoreFake } from '../../_fakes/music-player/music-store.fake';
import { createAppClientsFake } from '../app-clients.fake';
import { toCatalogTrack } from '../music-library/catalog-track';
import { openTasks } from '../task/task-routes';

type Fakes = NonNullable<Parameters<typeof createAppClientsFake>[0]>;

type FilledFakes = Omit<Fakes, 'musicSound' | 'musicStore'> & {
  titles?: string[];
  musicSound?: MusicSoundFake;
  musicStore?: MusicStoreFake;
};

export async function openMusic(
  address: string,
  {
    titles = [],
    musicSound = new MusicSoundFake(),
    musicStore = new MusicStoreFake(),
    ...fakes
  }: FilledFakes = {}
) {
  const musicCatalog = new MusicCatalogFake([], [], titles.map(toFileTrack));
  const clients = createAppClientsFake({ musicCatalog, ...fakes, musicSound, musicStore });
  await openTasks(clients, address);
  return {
    clients,
    musicSound,
    musicStore,
    user: userEvent.setup(),
    reportSound: (event: SoundReport) => act(async () => musicSound.report(event)),
  };
}

export function getMusicBar() {
  return within(screen.getByLabelText('Music bar'));
}

function toFileTrack(title: string) {
  const path = `${title.toLowerCase().replaceAll(' ', '-')}.mp3`;
  const tags = { title, artist: 'Lumen Trio', album: 'Daylight', lengthInSeconds: 180 };
  return toCatalogTrack(path, tags);
}
