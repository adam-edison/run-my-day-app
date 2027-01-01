import { act, screen } from '@testing-library/react-native';

import {
  firstItemId,
  openSoundPage,
  readRowNames,
  soundsAddress,
  stretchId,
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

describe('the sounds of a step while another device changes them', () => {
  it('shows a vibration that another device added, without a reload', async () => {
    const { server } = await openSoundPage(soundsAddress, { tasks: [toWorkout()] });
    const [task] = server.taskApi.tasks;
    const [step] = task!.steps;
    const added = { id: firstItemId, type: 'vibration' as const };

    await server.taskApi.saveTask({
      id: stretchId,
      editEventId: null,
      title: task!.title,
      due: null,
      repeat: null,
      steps: [{ ...step!, startSounds: [{ id: stretchId, type: 'announcement' }, added] }],
    });
    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await waitForSaves();

    expect(readRowNames('Sounds and vibrations')).toEqual(['Announcement', 'Vibration']);
  });

  it('shows the new name of a sound, and takes the sound away when it is removed', async () => {
    const whistle = { id: firstItemId, type: 'ownSound' as const, ownSoundId: whistleId };
    const { server } = await openSoundPage(soundsAddress, {
      names: ['Whistle'],
      tasks: [toWorkout([whistle])],
    });

    await server.ownSoundApi.renameOwnSound({ id: whistleId, name: 'Start' });
    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await waitForSaves();
    expect(readRowNames('Sounds and vibrations')).toEqual(['Start']);
    await server.ownSoundApi.deleteOwnSound({ id: whistleId });
    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await waitForSaves();

    expect(screen.getByText('Nothing plays when this step starts.')).toBeOnTheScreen();
  });

  it('says that your changes are not saved when the server refuses them', async () => {
    const { server, user } = await openSoundPage(soundsAddress, { tasks: [toWorkout()] });
    server.refuse('saveTask', 'taskLocked');

    await user.press(screen.getByRole('button', { name: 'Add a vibration' }));
    await waitForSaves();

    expect(await screen.findByText(/Your changes are not saved\.$/)).toBeOnTheScreen();
  });

  it('says that the step is gone on the page of a deleted step', async () => {
    await openSoundPage(`/tasks/${stretchId}/steps/${whistleId}/sounds`, {
      tasks: [toWorkout()],
    });

    expect(screen.getByText('This step is no longer in the task.')).toBeOnTheScreen();
  });
});
