import { screen } from 'expo-router/testing-library';

import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import {
  addFilter,
  chooseCondition,
  openLibraryWith,
  openValues,
} from '../../_fixtures/music-library/library-filters';

describe('values of a library filter', () => {
  it('lists each artist once from A to Z, and keeps the list open while two are ticked', async () => {
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', { artist: 'Zoe' }),
      toCatalogTrack('b.mp3', { artist: 'Ada' }),
      toCatalogTrack('c.mp3', { artist: 'Ada' }),
      toCatalogTrack('d.mp3', { artist: 'Marlow' }),
      toCatalogTrack('e.mp3'),
    ]);
    await addFilter(user, 'Artist');
    expect(screen.getByText('5 of 5 tracks match')).toBeOnTheScreen();

    const list = await openValues(user, 'Artist');
    const rows = list.getAllByRole('checkbox');
    const names = rows.map(row => String(row.props.accessibilityLabel));
    const parentRoles = rows.map(row => row.parent?.props.role);
    await user.press(list.getByRole('checkbox', { name: 'Ada' }));
    await user.press(list.getByRole('checkbox', { name: 'Zoe' }));

    expect(names).toEqual(['Ada', 'Marlow', 'Zoe']);
    expect(parentRoles).toEqual(['listitem', 'listitem', 'listitem']);
    expect(list.getByRole('checkbox', { name: 'Ada' })).toBeChecked();
    expect(list.getByRole('checkbox', { name: 'Marlow' })).not.toBeChecked();
    expect(list.getByRole('checkbox', { name: 'Zoe' })).toBeChecked();
    await user.press(list.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('checkbox', { name: 'Ada' })).not.toBeOnTheScreen();
    expect(screen.getByText('3 of 5 tracks match')).toBeOnTheScreen();
  });

  it('removes an artist by a second tick in the list, and by a press in the sheet', async () => {
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', { artist: 'Ada' }),
      toCatalogTrack('b.mp3', { artist: 'Zoe' }),
      toCatalogTrack('c.mp3', { artist: 'Marlow' }),
    ]);
    await addFilter(user, 'Artist');
    const list = await openValues(user, 'Artist');
    await user.press(list.getByRole('checkbox', { name: 'Ada' }));
    await user.press(list.getByRole('checkbox', { name: 'Zoe' }));

    await user.press(list.getByRole('checkbox', { name: 'Ada' }));
    await user.press(list.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('button', { name: 'Ada' })).not.toBeOnTheScreen();
    expect(screen.getByText('1 of 3 tracks match')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Zoe' }));
    expect(screen.queryByRole('button', { name: 'Zoe' })).not.toBeOnTheScreen();
    expect(screen.getByText('3 of 3 tracks match')).toBeOnTheScreen();
  });

  it('finds "Marlow" for "MAR", and says that no value matches "polka"', async () => {
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', { artist: 'Ada' }),
      toCatalogTrack('b.mp3', { artist: 'Marlow' }),
    ]);
    await addFilter(user, 'Artist');
    const list = await openValues(user, 'Artist');

    await user.type(list.getByLabelText('Search values'), 'MAR');

    expect(list.getByRole('checkbox', { name: 'Marlow' })).toBeOnTheScreen();
    expect(list.queryByRole('checkbox', { name: 'Ada' })).not.toBeOnTheScreen();
    await user.clear(list.getByLabelText('Search values'));
    await user.type(list.getByLabelText('Search values'), 'polka');
    expect(list.getByText('No value matches "polka".')).toBeOnTheScreen();
    expect(list.queryByRole('checkbox')).not.toBeOnTheScreen();
  });

  it('draws only the first rows of 5,000 artists, and finds "Artist 4321" by search', async () => {
    const user = await openLibraryWith(
      Array.from({ length: 5000 }, (_, index) =>
        toCatalogTrack(`${index}.mp3`, { artist: `Artist ${String(index).padStart(4, '0')}` })
      )
    );
    await addFilter(user, 'Artist');
    const list = await openValues(user, 'Artist');
    expect(list.getAllByRole('checkbox').length).toBeLessThanOrEqual(40);

    await user.type(list.getByLabelText('Search values'), '4321');

    expect(list.getAllByRole('checkbox')).toHaveLength(1);
    expect(list.getByRole('checkbox', { name: 'Artist 4321' })).toBeOnTheScreen();
  });

  it('says that there are no values when no track has a mood', async () => {
    const user = await openLibraryWith([toCatalogTrack('a.mp3', { artist: 'Ada' })]);
    await addFilter(user, 'Mood');

    const list = await openValues(user, 'Mood');

    expect(list.getByText('There are no values to choose.')).toBeOnTheScreen();
    expect(list.queryByLabelText('Search values')).not.toBeOnTheScreen();
  });

  it('keeps the chosen genre for "is none of", and hides it for "is empty"', async () => {
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', { title: 'Slow Kettle', genres: ['Rock', 'Pop'] }),
      toCatalogTrack('b.mp3', { title: 'Green Hour', genres: ['Jazz'] }),
      toCatalogTrack('c.mp3', { title: 'First Coffee' }),
    ]);
    await addFilter(user, 'Genre');
    const list = await openValues(user, 'Genre');
    await user.press(list.getByRole('checkbox', { name: 'Rock' }));
    await user.press(list.getByRole('button', { name: 'Close' }));
    expect(screen.getByText('1 of 3 tracks match')).toBeOnTheScreen();

    await chooseCondition(user, 'is none of');

    expect(screen.getByRole('button', { name: 'Rock' })).toBeOnTheScreen();
    expect(screen.getByText('2 of 3 tracks match')).toBeOnTheScreen();
    await chooseCondition(user, 'is empty');
    expect(screen.queryByRole('button', { name: 'Rock' })).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add Genre' })).not.toBeOnTheScreen();
    expect(screen.getByText('1 of 3 tracks match')).toBeOnTheScreen();
  });
});
