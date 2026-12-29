import { screen, within } from '@testing-library/react-native';

import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import {
  addFilter,
  chooseCondition,
  openLibraryWith,
} from '../../_fixtures/music-library/library-filters';
import { closeSheet, openSorts } from '../../_fixtures/task-view/view-tools';

describe('values of a track in the library', () => {
  it('shows the BPM on each row while a BPM filter is in use, and hides it after Clear', async () => {
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', { title: 'First Coffee', artist: 'Lumen Trio', bpm: 118 }),
      toCatalogTrack('b.mp3', { title: 'Green Hour', bpm: 90 }),
    ]);
    expect(screen.queryByText(/BPM/)).not.toBeOnTheScreen();

    await addFilter(user, 'BPM');
    await chooseCondition(user, 'is between');
    await user.type(screen.getByLabelText('Lowest'), '80');
    await closeSheet(user);

    const coffee = within(screen.getByRole('button', { name: /^First Coffee/ }));
    expect(coffee.getByText('Lumen Trio')).toBeOnTheScreen();
    expect(coffee.getByText('118 BPM')).toBeOnTheScreen();
    expect(screen.getByText('90 BPM')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText(/BPM/)).not.toBeOnTheScreen();
  });

  it('shows the value of a sort on each row', async () => {
    const user = await openLibraryWith([toCatalogTrack('a.mp3', { title: 'Tide', year: 2020 })]);

    await openSorts(user);
    await user.press(screen.getByRole('button', { name: 'Add sort' }));
    await user.press(screen.getByRole('button', { name: /^Sort field/ }));
    await user.press(await screen.findByRole('menuitem', { name: 'Year' }));
    await closeSheet(user);

    expect(screen.getByText('2020')).toBeOnTheScreen();
  });

  it.each(['pressed', 'held'])('shows every value of a track that is %s', async action => {
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', {
        title: 'Slow Kettle',
        artist: 'Mara Lindqvist',
        album: 'Tides',
        albumArtist: 'Various Artists',
        discNumber: null,
        trackNumber: 7,
        genres: ['Piano', 'Folk'],
        year: 2020,
        bpm: 88,
        key: 'Am',
        language: null,
        mood: null,
        lengthInSeconds: 227,
        addedAt: '2020-12-01T17:00:00.000Z',
      }),
    ]);
    const row = screen.getByRole('button', { name: /Slow Kettle.*3:47/ });

    await (action === 'held' ? user.longPress(row, { duration: 600 }) : user.press(row));

    const details = within(screen.getByLabelText('Track details'));
    const shown = [
      ['Title', 'Slow Kettle'],
      ['Artist', 'Mara Lindqvist'],
      ['Album', 'Tides'],
      ['Album artist', 'Various Artists'],
      ['Disc number', 'None'],
      ['Track number', '7'],
      ['Genre', 'Piano, Folk'],
      ['Mood', 'None'],
      ['Year', '2020'],
      ['BPM', '88'],
      ['Key', 'Am'],
      ['Language', 'None'],
      ['Length', '3:47'],
      ['Date added', 'Dec 1 2020'],
      ['Plays', '0'],
      ['Last played', 'None'],
    ] as const;
    for (const [label, value] of shown) {
      expect(within(details.getByLabelText(label)).getByText(value)).toBeOnTheScreen();
    }
    await user.press(details.getByRole('button', { name: 'Close' }));
    expect(screen.queryByLabelText('Track details')).not.toBeOnTheScreen();
  });

  it('opens the playlists and not the details when the + button of a track is pressed', async () => {
    const user = await openLibraryWith([toCatalogTrack('a.mp3', { title: 'Slow Kettle' })]);

    await user.press(screen.getByRole('button', { name: 'Add Slow Kettle to a playlist' }));

    expect(screen.getByLabelText('Add to a playlist')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Track details')).not.toBeOnTheScreen();
  });
});
