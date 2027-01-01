import { screen } from '@testing-library/react-native';

import { signOutFromAccountMenu } from '../../_fixtures/authentication/sign-out';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { MusicStoreFake } from '../../_fakes/music-player/music-store.fake';
import { getMusicBar, openMusic } from '../../_fixtures/music-player/open-music';
import { toQueuedTrack } from '../../_fixtures/music-player/queued-track';

describe('music after the app opens again', () => {
  it('shows the same track paused at the same place, and goes on there with the same next track', async () => {
    const titles = ['First Coffee', 'Green Hour'];
    const before = await openMusic('/library', { titles });
    await before.user.press(await screen.findByRole('button', { name: 'Play First Coffee' }));
    await before.reportSound({ type: 'soundMoved', seconds: 63 });
    await screen.unmount();

    const { musicStore } = before;
    const { user, musicSound } = await openMusic('/tasks', { titles, musicStore });

    await screen.findByLabelText('Music bar');
    expect(getMusicBar().getByText('First Coffee')).toBeOnTheScreen();
    expect(getMusicBar().getByText('1:03')).toBeOnTheScreen();
    expect(musicSound.started).toEqual([]);
    await user.press(getMusicBar().getByRole('button', { name: 'Play the music' }));
    expect(musicSound.started).toEqual([
      { file: { folderId: 'music', path: 'first-coffee.mp3' }, seconds: 63, volume: 1 },
    ]);
    await user.press(getMusicBar().getByRole('button', { name: 'Next track' }));
    expect(getMusicBar().getByText('Green Hour')).toBeOnTheScreen();
  });

  it('shows no bar when the last track had ended before', async () => {
    const titles = ['Green Hour'];
    const before = await openMusic('/library', { titles });
    await before.user.press(await screen.findByRole('button', { name: 'Play Green Hour' }));
    await before.reportSound({ type: 'soundEnded' });
    await screen.unmount();

    const { musicStore } = before;
    await openMusic('/library', { titles, musicStore });

    expect(await screen.findByRole('button', { name: 'Play Green Hour' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Music bar')).toBeNull();
    expect(musicStore.saved).toEqual([]);
  });

  it('is forgotten after signing out', async () => {
    const tracks = [toQueuedTrack('Green Hour')];
    const heardPart = { seconds: 12, heardSeconds: 12, isPlayRecorded: false };
    const place = { layerKey: null, index: 0, ...heardPart, heldByRun: null, isWanted: false };
    const musicStore = new MusicStoreFake([{ source: { type: 'library' }, tracks, ...place }]);

    await signOutFromAccountMenu(createAppClientsFake({ musicStore }));

    expect(musicStore.saved).toEqual([]);
  });
});
