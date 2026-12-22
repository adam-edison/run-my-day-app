import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('library page', () => {
  it('opens Settings from "Open Music Library settings" when there are no tracks', async () => {
    await openTasks(createAppClientsFake(), '/library');
    const user = userEvent.setup();

    expect(await screen.findByText('No tracks yet')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Open Music Library settings' }));

    expect(await screen.findByRole('heading', { name: 'Music Library' })).toBeOnTheScreen();
  });

  it('lists tracks by title, and leaves out a missing artist and mood', async () => {
    const tracks = [
      toCatalogTrack('b.mp3', { title: 'Slow Kettle', artist: 'Ada', mood: 'calm' }),
      toCatalogTrack('01 - first coffee.mp3', { lengthInSeconds: 65.4 }),
    ];
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    await openTasks(createAppClientsFake({ musicCatalog }), '/library');

    const titles = await screen.findAllByText(/^(First Coffee|Slow Kettle)$/);

    expect(titles[0]).toHaveTextContent('First Coffee');
    expect(titles[1]).toHaveTextContent('Slow Kettle');
    expect(screen.getByText('1:05')).toBeOnTheScreen();
    expect(screen.getByText('Ada · calm · 3:20')).toBeOnTheScreen();
    expect(screen.getByText('2 tracks')).toBeOnTheScreen();
  });

  it('shows "1 of 2 tracks" when the missing metadata filter looks for Artist', async () => {
    const tracks = [
      toCatalogTrack('a.mp3', { title: 'Slow Kettle', artist: 'Ada' }),
      toCatalogTrack('b.mp3', { title: 'Green Hour' }),
    ];
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    await openTasks(createAppClientsFake({ musicCatalog }), '/library');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: /^Filter/ }));
    await user.press(screen.getByRole('button', { name: 'Add filter' }));
    await user.press(screen.getByRole('button', { name: 'Field, Title' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Missing metadata' }));
    expect(screen.getByText('2 tracks')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Artist' }));

    expect(screen.getByText('1 of 2 tracks')).toBeOnTheScreen();
    expect(screen.getByText('Green Hour')).toBeOnTheScreen();
    expect(screen.queryByText('Slow Kettle')).not.toBeOnTheScreen();
  });

  it('filters by a length of more than 3 minutes, and names those minutes on Remove', async () => {
    const tracks = [
      toCatalogTrack('short.mp3', { lengthInSeconds: 170 }),
      toCatalogTrack('long.mp3', { lengthInSeconds: 190 }),
    ];
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    await openTasks(createAppClientsFake({ musicCatalog }), '/library');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: /^Filter/ }));
    await user.press(screen.getByRole('button', { name: 'Add filter' }));
    await user.press(screen.getByRole('button', { name: 'Field, Title' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Length' }));
    await user.press(screen.getByRole('button', { name: /^Condition/ }));
    await user.press(await screen.findByRole('menuitem', { name: 'more than' }));
    await user.type(screen.getByPlaceholderText('Minutes'), '3');

    expect(screen.getByText('1 of 2 tracks')).toBeOnTheScreen();
    expect(screen.getByText('Long')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Remove filter Length more than 3' })
    ).toBeOnTheScreen();
  });

  it('says that no tracks match a search for "polka"', async () => {
    const musicCatalog = new MusicCatalogFake([], [], [toCatalogTrack('a.mp3')]);
    await openTasks(createAppClientsFake({ musicCatalog }), '/library');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Search tracks'), 'polka');

    expect(await screen.findByText('No tracks match the search and filters.')).toBeOnTheScreen();
  });

  it('shows 101–120 after Next, and 1–50 after 50 per page is chosen', async () => {
    const tracks = Array.from({ length: 120 }, (_, index) => toCatalogTrack(`${index}.mp3`));
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    await openTasks(createAppClientsFake({ musicCatalog }), '/library');
    const user = userEvent.setup();

    expect(await screen.findByText('1–100 of 120')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    await user.press(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('101–120 of 120')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    await user.press(screen.getByRole('button', { name: /^Tracks per page/ }));
    await user.press(await screen.findByRole('menuitem', { name: '50 per page' }));

    expect(await screen.findByText('1–50 of 120')).toBeOnTheScreen();
  });

  it('shows the tracks after a failed load and Try again', async () => {
    const musicCatalog = new MusicCatalogFake([], [], [toCatalogTrack('song.mp3')]);
    jest.spyOn(musicCatalog, 'listTracks').mockRejectedValueOnce(new Error('The disk is full'));
    await openTasks(createAppClientsFake({ musicCatalog }), '/library');
    const user = userEvent.setup();

    expect(await screen.findByText('Your tracks could not be loaded.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Song')).toBeOnTheScreen();
  });
});
