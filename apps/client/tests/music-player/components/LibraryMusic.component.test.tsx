import { screen, within } from '@testing-library/react-native';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import { getMusicBar, openMusic } from '../../_fixtures/music-player/open-music';

describe('playing from the Library', () => {
  it('turns the play button of the playing track into a pause button, and goes on from the pause', async () => {
    const titles = ['First Coffee', 'Green Hour'];
    const { user, musicSound } = await openMusic('/library', { titles });

    await user.press(await screen.findByRole('button', { name: 'Play Green Hour' }));

    const row = screen.getByRole('button', { name: /^Green Hour/ }).parent;
    expect(row).toHaveStyle({ backgroundColor: '#FBEEDB' });
    expect(screen.getByRole('button', { name: 'Play First Coffee' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Pause Green Hour' }));
    await user.press(screen.getByRole('button', { name: 'Play Green Hour' }));
    expect(musicSound.commands).toEqual(['pause', 'resume']);
    expect(musicSound.startedPaths).toEqual(['green-hour.mp3']);
  });

  it('keeps the music when the row opens Track details and + opens the playlists', async () => {
    const titles = ['First Coffee', 'Green Hour'];
    const { user, musicSound } = await openMusic('/library', { titles });
    await user.press(await screen.findByRole('button', { name: 'Play Green Hour' }));

    await user.press(screen.getByRole('button', { name: /^First Coffee/ }));
    const details = within(await screen.findByLabelText('Track details'));
    await user.press(details.getByRole('button', { name: 'Close' }));
    await user.press(screen.getByRole('button', { name: 'Add First Coffee to a playlist' }));

    expect(await screen.findByLabelText('Add to a playlist')).toBeOnTheScreen();
    expect(musicSound.startedPaths).toEqual(['green-hour.mp3']);
    expect(musicSound.commands).toEqual([]);
  });

  it('goes on with the found tracks of the search, also after the search changes', async () => {
    const titles = ['Blue Coffee', 'Green Hour', 'Slow Coffee', 'Warm Coffee'];
    const { user, musicSound, reportSound } = await openMusic('/library', { titles });
    await user.press(await screen.findByRole('button', { name: 'Search tracks' }));
    await user.type(screen.getByLabelText('Search tracks'), 'coffee');
    await user.press(screen.getByRole('button', { name: 'Play Blue Coffee' }));

    await user.clear(screen.getByLabelText('Search tracks'));
    await reportSound({ type: 'soundEnded' });

    expect(musicSound.startedPaths).toEqual(['blue-coffee.mp3', 'slow-coffee.mp3']);
  });

  it('goes on with the first track of the next page after the last one of a page', async () => {
    const titles = Array.from({ length: 101 }, (_, index) => `Track ${100 + index}`);
    const { user, musicSound, reportSound } = await openMusic('/library', { titles });
    await screen.findByRole('button', { name: 'Play Track 100' });
    await user.press(screen.getByRole('button', { name: 'Next' }));
    await user.press(await screen.findByRole('button', { name: 'Play Track 200' }));
    await user.press(getMusicBar().getByRole('button', { name: 'Previous track' }));

    await reportSound({ type: 'soundEnded' });

    expect(musicSound.startedPaths).toEqual(['track-200.mp3', 'track-199.mp3', 'track-200.mp3']);
  });

  it('plays every track of an artist in the order of the page with "Play all"', async () => {
    const artist = 'Mara Lindqvist';
    const tracks = [
      toCatalogTrack('boats.mp3', { title: 'Paper Boats', artist, album: 'Quiet', year: 2022 }),
      toCatalogTrack('tide.mp3', { title: 'Low Tide', artist, album: 'Tides', year: 2020 }),
      toCatalogTrack('other.mp3', { title: 'Other', artist: 'Teo Abara' }),
    ];
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    const address = '/library/artist?name=Mara%20Lindqvist';
    const { user, musicSound, reportSound } = await openMusic(address, { musicCatalog });

    await user.press(await screen.findByRole('button', { name: 'Play all' }));
    expect(getMusicBar().getByText('Low Tide')).toBeOnTheScreen();
    await reportSound({ type: 'soundEnded' });
    await reportSound({ type: 'soundEnded' });

    expect(musicSound.startedPaths).toEqual(['tide.mp3', 'boats.mp3']);
    expect(screen.queryByLabelText('Music bar')).toBeNull();
  });
});
