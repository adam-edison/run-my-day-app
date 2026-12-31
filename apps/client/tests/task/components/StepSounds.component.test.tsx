import { act, fireEvent, screen } from '@testing-library/react-native';

import { closeStep, openStep } from '../../_fixtures/task/step-list';
import {
  bellId,
  openSoundPage,
  firstItemId,
  soundsAddress,
  stepAddress,
  stretchAddress,
  stretchId,
  readRowNames,
  toSongTrack,
  toWorkout,
  waitForSaves,
  whistleId,
} from '../../_fixtures/own-sound/sound-pages';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the sounds and vibrations of a step', () => {
  it('shows only the announcement for a new step, with the name of the step', async () => {
    const { user } = await openSoundPage(stretchAddress, { tasks: [toWorkout()] });
    await openStep(user, 'Stretch');

    await user.press(
      await screen.findByRole('button', { name: 'Sounds and vibrations, Announcement' })
    );

    expect(await screen.findByText('When it starts')).toBeOnTheScreen();
    expect(readRowNames('Sounds and vibrations')).toEqual(['Announcement']);
    expect(screen.getByText(/"Stretch"/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add the announcement' })).toBeNull();
  });

  it('hides the row while "When it starts" is off, and keeps the list', async () => {
    const task = toWorkout([{ id: firstItemId, type: 'vibration' }]);
    const { user } = await openSoundPage(stepAddress, { tasks: [task] });
    const start = screen.getByRole('switch', { name: 'When it starts' });

    await user.press(start);
    expect(screen.queryByRole('button', { name: /^Sounds and vibrations/ })).toBeNull();
    await user.press(start);

    expect(
      screen.getByRole('button', { name: 'Sounds and vibrations, Vibration' })
    ).toBeOnTheScreen();
  });

  it('adds two vibrations, and saves them', async () => {
    const { server, user } = await openSoundPage(soundsAddress, {
      tasks: [toWorkout()],
    });

    await user.press(screen.getByRole('button', { name: 'Add a vibration' }));
    await user.press(screen.getByRole('button', { name: 'Add a vibration' }));
    await waitForSaves();

    expect(readRowNames('Sounds and vibrations')).toEqual([
      'Announcement',
      'Vibration',
      'Vibration',
    ]);
    expect(server.taskApi.tasks[0]?.steps[0]?.startSounds).toMatchObject([
      { type: 'announcement' },
      { type: 'vibration' },
      { type: 'vibration' },
    ]);
  });

  it('removes the announcement, and adds it back at the end', async () => {
    const task = toWorkout([
      { id: stretchId, type: 'announcement' },
      { id: firstItemId, type: 'vibration' },
    ]);
    const { user } = await openSoundPage(soundsAddress, { tasks: [task] });

    await user.press(screen.getByRole('button', { name: 'Remove Announcement' }));
    expect(readRowNames('Sounds and vibrations')).toEqual(['Vibration']);
    await user.press(screen.getByRole('button', { name: 'Add the announcement' }));

    expect(readRowNames('Sounds and vibrations')).toEqual(['Vibration', 'Announcement']);
    expect(screen.queryByRole('button', { name: 'Add the announcement' })).toBeNull();
  });

  it('moves a row up, and saves the new order', async () => {
    const task = toWorkout([
      { id: stretchId, type: 'announcement' },
      { id: firstItemId, type: 'builtInSound', name: 'wineGlass' },
    ]);
    const { server } = await openSoundPage(soundsAddress, {
      tasks: [task],
    });

    await act(() =>
      fireEvent(screen.getByLabelText('Move Wine glass'), 'accessibilityAction', {
        nativeEvent: { actionName: 'moveUp' },
      })
    );
    await waitForSaves();

    expect(readRowNames('Sounds and vibrations')).toEqual(['Wine glass', 'Announcement']);
    expect(server.taskApi.tasks[0]?.steps[0]?.startSounds).toMatchObject([
      { type: 'builtInSound' },
      { type: 'announcement' },
    ]);
  });

  it('moves a row above the one before it while the step still holds a removed sound', async () => {
    const task = toWorkout([
      { id: stretchId, type: 'announcement' },
      { id: bellId, type: 'ownSound', ownSoundId: whistleId },
      { id: firstItemId, type: 'builtInSound', name: 'wineGlass' },
    ]);
    await openSoundPage(soundsAddress, { tasks: [task] });

    await act(() =>
      fireEvent(screen.getByLabelText('Move Wine glass'), 'accessibilityAction', {
        nativeEvent: { actionName: 'moveUp' },
      })
    );
    await waitForSaves();

    expect(readRowNames('Sounds and vibrations')).toEqual(['Wine glass', 'Announcement']);
  });

  it('says that nothing plays after you remove every item, on both pages', async () => {
    const { user } = await openSoundPage(stepAddress, { tasks: [toWorkout()] });
    await user.press(screen.getByRole('button', { name: /^Sounds and vibrations/ }));

    await user.press(await screen.findByRole('button', { name: 'Remove Announcement' }));
    expect(screen.getByText('Nothing plays when this step starts.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Back to the step' }));

    expect(
      await screen.findByRole('button', { name: 'Sounds and vibrations, Nothing' })
    ).toBeOnTheScreen();
  });

  it('puts a removed item back with Undo, and removes it again with Redo', async () => {
    const { server, user } = await openSoundPage(stretchAddress, { tasks: [toWorkout()] });
    await openStep(user, 'Stretch');
    await user.press(await screen.findByRole('button', { name: /^Sounds and vibrations/ }));
    await user.press(await screen.findByRole('button', { name: 'Remove Announcement' }));
    await user.press(screen.getByRole('button', { name: 'Back to the step' }));
    await closeStep(user);
    await waitForSaves();

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await waitForSaves();
    const afterUndo = server.taskApi.tasks[0]?.steps[0]?.startSounds;
    await user.press(screen.getByRole('button', { name: 'Redo' }));
    await waitForSaves();

    expect(afterUndo).toMatchObject([{ type: 'announcement' }]);
    expect(server.taskApi.tasks[0]?.steps[0]?.startSounds).toEqual([]);
  });

  it('shows the list of a canceled task, and changes nothing', async () => {
    const task = toWorkout([{ id: firstItemId, type: 'vibration' }], 'canceled');
    await openSoundPage(soundsAddress, { tasks: [task] });

    expect(readRowNames('Sounds and vibrations')).toEqual(['Vibration']);
    expect(screen.getByRole('button', { name: 'Remove Vibration' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add a sound' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add a vibration' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add the announcement' })).toBeDisabled();
  });

  it('says which sound of yours is not on this device', async () => {
    const task = toWorkout([{ id: firstItemId, type: 'ownSound', ownSoundId: whistleId }]);

    await openSoundPage(soundsAddress, {
      names: ['Whistle'],
      tasks: [task],
    });

    expect(screen.getByText('Whistle')).toBeOnTheScreen();
    expect(screen.getByText('Not on this device')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Play Whistle' })).toBeNull();
  });

  it('shows the warning icon on a track without its file on this device', async () => {
    const track = toSongTrack('Slow Kettle');

    await openSoundPage(soundsAddress, {
      tasks: [toWorkout([{ id: firstItemId, type: 'track', track }])],
    });

    expect(screen.getByText('Slow Kettle')).toBeOnTheScreen();
    expect(screen.getByLabelText('File missing')).toBeOnTheScreen();
    expect(screen.queryByText('Not on this device')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Play Slow Kettle' })).toBeNull();
  });
});
