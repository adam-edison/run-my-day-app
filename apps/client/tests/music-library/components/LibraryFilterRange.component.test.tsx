import { screen } from 'expo-router/testing-library';

import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import {
  addFilter,
  chooseCondition,
  openLibraryWith,
} from '../../_fixtures/music-library/library-filters';
import { closeSheet, openFilters } from '../../_fixtures/task-view/view-tools';

describe('range of a library filter', () => {
  it('narrows the tracks by a lowest and a highest BPM, with no limit for an empty box', async () => {
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', { bpm: 120 }),
      toCatalogTrack('b.mp3', { bpm: 140 }),
      toCatalogTrack('c.mp3', { bpm: 160 }),
      toCatalogTrack('d.mp3', { bpm: null }),
    ]);
    await addFilter(user, 'BPM');
    await chooseCondition(user, 'is between');
    expect(screen.getByText('4 of 4 tracks match')).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Lowest'), '140');
    expect(screen.getByText('2 of 4 tracks match')).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Highest'), '140');
    expect(screen.getByText('1 of 4 tracks match')).toBeOnTheScreen();
    await user.clear(screen.getByLabelText('Lowest'));
    expect(screen.getByText('2 of 4 tracks match')).toBeOnTheScreen();
    await user.clear(screen.getByLabelText('Highest'));

    expect(screen.getByText('4 of 4 tracks match')).toBeOnTheScreen();
  });

  it('matches no track and keeps both numbers when the lowest BPM is above the highest', async () => {
    const user = await openLibraryWith([toCatalogTrack('a.mp3', { bpm: 130 })]);
    await addFilter(user, 'BPM');
    await chooseCondition(user, 'is between');

    await user.type(screen.getByLabelText('Lowest'), '140');
    await user.type(screen.getByLabelText('Highest'), '120');

    expect(screen.getByText('0 of 1 track matches')).toBeOnTheScreen();
    expect(screen.getByLabelText('Lowest')).toHaveDisplayValue('140');
    expect(screen.getByLabelText('Highest')).toHaveDisplayValue('120');
  });

  it('takes a length in minutes, and names the range on the button that removes it', async () => {
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', { lengthInSeconds: 180 }),
      toCatalogTrack('b.mp3', { lengthInSeconds: 240 }),
      toCatalogTrack('c.mp3', { lengthInSeconds: 300 }),
    ]);
    await addFilter(user, 'Length');
    await chooseCondition(user, 'is between');

    await user.type(screen.getByLabelText('Lowest minutes'), '3.5');
    expect(
      screen.getByRole('button', { name: 'Remove filter Length is between 3.5 and no highest' })
    ).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Highest minutes'), '4');

    expect(screen.getByText('1 of 3 tracks match')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Remove filter Length is between 3.5 and 4' })
    ).toBeOnTheScreen();
  });

  it.each([
    ['4.15', 249],
    ['2.05', 123],
    ['1.17', 70.2],
  ])('includes a track of exactly %s minutes, and shows %s again', async (minutes, seconds) => {
    const user = await openLibraryWith([toCatalogTrack('a.mp3', { lengthInSeconds: seconds })]);
    await addFilter(user, 'Length');
    await chooseCondition(user, 'is between');
    await user.type(screen.getByLabelText('Highest minutes'), minutes);
    expect(screen.getByText('1 of 1 track matches')).toBeOnTheScreen();

    await closeSheet(user);
    await openFilters(user);

    expect(screen.getByLabelText('Highest minutes')).toHaveDisplayValue(minutes);
  });

  it('includes a track of exactly 4:09 for a lowest length of 4.15 minutes', async () => {
    const user = await openLibraryWith([toCatalogTrack('a.mp3', { lengthInSeconds: 249 })]);
    await addFilter(user, 'Length');
    await chooseCondition(user, 'is between');

    await user.type(screen.getByLabelText('Lowest minutes'), '4.15');

    expect(screen.getByText('1 of 1 track matches')).toBeOnTheScreen();
  });

  it('keeps both years after the sheet is closed and opened again', async () => {
    const user = await openLibraryWith([toCatalogTrack('a.mp3', { year: 1985 })]);
    await addFilter(user, 'Year');
    await chooseCondition(user, 'is between');
    await user.type(screen.getByLabelText('Lowest'), '1980');
    await user.type(screen.getByLabelText('Highest'), '1989');

    await closeSheet(user);
    await openFilters(user);

    expect(screen.getByLabelText('Lowest')).toHaveDisplayValue('1980');
    expect(screen.getByLabelText('Highest')).toHaveDisplayValue('1989');
  });

  it('counts text that is not a number as an empty box', async () => {
    const user = await openLibraryWith([toCatalogTrack('a.mp3', { bpm: 120 })]);
    await addFilter(user, 'BPM');
    await chooseCondition(user, 'is between');

    await user.type(screen.getByLabelText('Lowest'), 'fast');

    expect(screen.getByText('1 of 1 track matches')).toBeOnTheScreen();
  });

  it('shows one empty box after the condition changes to "at least"', async () => {
    const user = await openLibraryWith([toCatalogTrack('a.mp3', { bpm: 120 })]);
    await addFilter(user, 'BPM');
    await chooseCondition(user, 'is between');
    await user.type(screen.getByLabelText('Lowest'), '140');
    expect(screen.getByText('0 of 1 track matches')).toBeOnTheScreen();

    await chooseCondition(user, 'at least');

    expect(screen.queryByLabelText('Lowest')).not.toBeOnTheScreen();
    expect(screen.getByLabelText('Value')).toHaveDisplayValue('');
    expect(screen.getByText('1 of 1 track matches')).toBeOnTheScreen();
  });

  it('offers "is between" for BPM, and not for the title', async () => {
    const user = await openLibraryWith([toCatalogTrack('a.mp3')]);
    await addFilter(user, 'BPM');

    await chooseCondition(user, 'is between');
    expect(screen.getByLabelText('Lowest')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Field, BPM' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Title' }));
    await user.press(screen.getByRole('button', { name: /^Condition/ }));

    expect(await screen.findByRole('menuitem', { name: 'contains' })).toBeOnTheScreen();
    expect(screen.queryByRole('menuitem', { name: 'is between' })).not.toBeOnTheScreen();
  });
});
