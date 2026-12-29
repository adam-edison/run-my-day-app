import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import { openTasks } from '../../_fixtures/task/task-routes';
import { closeSheet, openFilters, openSorts } from '../../_fixtures/task-view/view-tools';

describe('library page', () => {
  it('opens the Music library page from "Open music folders" when there are no tracks', async () => {
    await openTasks(createAppClientsFake(), '/library');
    const user = userEvent.setup();

    expect(
      await screen.findByText('No tracks yet. Add a music folder and scan it.')
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'More' })).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Open music folders' }));

    expect(await screen.findByRole('heading', { name: 'Music library' })).toBeOnTheScreen();
  });

  it('opens the Music library page from "Music folders" in the menu', async () => {
    const musicCatalog = new MusicCatalogFake([], [], [toCatalogTrack('a.mp3')]);
    await openTasks(createAppClientsFake({ musicCatalog }), '/library');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'More' }));
    await user.press(screen.getByRole('menuitem', { name: 'Music folders' }));

    expect(await screen.findByRole('heading', { name: 'Music library' })).toBeOnTheScreen();
  });

  it('lists tracks by title with no sort set, each with its artist and its length', async () => {
    const tracks = [
      toCatalogTrack('b.mp3', {
        title: 'Slow Kettle',
        artist: 'Ada',
        mood: 'calm',
        lengthInSeconds: 3725,
      }),
      toCatalogTrack('01 - first coffee.mp3', { lengthInSeconds: 65.4 }),
    ];
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    await openTasks(createAppClientsFake({ musicCatalog }), '/library');

    const titles = await screen.findAllByText(/^(First Coffee|Slow Kettle)$/);

    expect(titles[0]).toHaveTextContent('First Coffee');
    expect(titles[1]).toHaveTextContent('Slow Kettle');
    expect(screen.getByText('Ada')).toBeOnTheScreen();
    expect(screen.getByText('1:05')).toBeOnTheScreen();
    expect(screen.getByText('1:02:05')).toBeOnTheScreen();
    expect(screen.queryByText(/calm/)).not.toBeOnTheScreen();
    expect(screen.getByText('Tracks')).toBeOnTheScreen();
    expect(screen.getByText('2')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: '1 sort' })).not.toBeOnTheScreen();
  });

  it('shows "1 of 2 tracks match" when the missing metadata filter looks for Artist', async () => {
    const tracks = [
      toCatalogTrack('a.mp3', { title: 'Slow Kettle', artist: 'Ada' }),
      toCatalogTrack('b.mp3', { title: 'Green Hour' }),
    ];
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    await openTasks(createAppClientsFake({ musicCatalog }), '/library');
    const user = userEvent.setup();

    await screen.findByRole('button', { name: 'More' });
    await openFilters(user);
    await user.press(screen.getByRole('button', { name: 'Add filter' }));
    await user.press(screen.getByRole('button', { name: 'Field, Title' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Missing metadata' }));
    expect(screen.getByText('2 of 2 tracks match')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Artist' }));

    expect(screen.getByText('1 of 2 tracks match')).toBeOnTheScreen();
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

    await screen.findByRole('button', { name: 'More' });
    await openFilters(user);
    await user.press(screen.getByRole('button', { name: 'Add filter' }));
    await user.press(screen.getByRole('button', { name: 'Field, Title' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Length' }));
    await user.press(screen.getByRole('button', { name: /^Condition/ }));
    await user.press(await screen.findByRole('menuitem', { name: 'more than' }));
    await user.type(screen.getByPlaceholderText('Minutes'), '3');

    expect(screen.getByText('1 of 2 tracks match')).toBeOnTheScreen();
    expect(screen.getByText('Long')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Remove filter Length more than 3' })
    ).toBeOnTheScreen();
  });

  it('removes the filter and the sort with one press on Clear, and keeps the search', async () => {
    const tracks = [
      toCatalogTrack('a.mp3', { title: 'Slow Kettle', artist: 'Ada' }),
      toCatalogTrack('b.mp3', { title: 'Slow Hour', artist: 'Zed' }),
      toCatalogTrack('c.mp3', { title: 'Night Drive', artist: 'Ada' }),
    ];
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    await openTasks(createAppClientsFake({ musicCatalog }), '/library');
    const user = userEvent.setup();
    await screen.findByRole('button', { name: 'More' });
    await openFilters(user);
    await user.press(screen.getByRole('button', { name: 'Add filter' }));
    await user.type(screen.getByLabelText('Value'), 'kettle');
    await closeSheet(user);
    await openSorts(user);
    await user.press(screen.getByRole('button', { name: 'Add sort' }));
    await closeSheet(user);
    await user.press(screen.getByRole('button', { name: 'Search tracks' }));
    await user.type(screen.getByLabelText('Search tracks'), 'slow');
    expect(screen.getByRole('button', { name: '1 filter' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: '1 sort' })).toBeOnTheScreen();
    expect(screen.queryByText('Slow Hour')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Clear' }));

    expect(screen.getByText('Slow Hour')).toBeOnTheScreen();
    expect(screen.getByText('Slow Kettle')).toBeOnTheScreen();
    expect(screen.queryByText('Night Drive')).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: '1 filter' })).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: '1 sort' })).not.toBeOnTheScreen();
  });

  it('says that no tracks match a search for the genre "polka"', async () => {
    const tracks = [toCatalogTrack('a.mp3', { genres: ['Polka'] })];
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    await openTasks(createAppClientsFake({ musicCatalog }), '/library');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Search tracks' }));
    await user.type(screen.getByLabelText('Search tracks'), 'polka');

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

  it('keeps the filter after a visit to Settings', async () => {
    const tracks = [
      toCatalogTrack('a.mp3', { title: 'Slow Kettle' }),
      toCatalogTrack('b.mp3', { title: 'Green Hour' }),
    ];
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    await openTasks(createAppClientsFake({ musicCatalog }), '/library');
    const user = userEvent.setup();
    await screen.findByRole('button', { name: 'More' });
    await openFilters(user);
    await user.press(screen.getByRole('button', { name: 'Add filter' }));
    await user.type(screen.getByLabelText('Value'), 'kettle');
    await closeSheet(user);

    await user.press(screen.getByRole('button', { name: 'Account' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Settings' }));
    expect(await screen.findByRole('link', { name: /Music library/ })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(await screen.findByRole('button', { name: '1 filter' })).toBeOnTheScreen();
    expect(screen.queryByText('Green Hour')).not.toBeOnTheScreen();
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
