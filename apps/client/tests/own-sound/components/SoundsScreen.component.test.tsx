import { screen, within } from '@testing-library/react-native';

import type { PickedFile } from '../../../src/announcement/default-sound.domain';
import {
  bellId,
  openSoundPage,
  firstItemId,
  toWorkout,
  waitForSaves,
  whistleId,
} from '../../_fixtures/own-sound/sound-pages';

const doorbell: PickedFile = {
  type: 'sound',
  sound: { name: 'doorbell.mp3', milliseconds: 900, bytes: new ArrayBuffer(4) },
};

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the tab "Sounds" in Music', () => {
  it('says what to do without a sound, and names an added sound after its file', async () => {
    const { server, user } = await openSoundPage('/sounds', { files: [doorbell] });
    expect(screen.getByRole('tab', { name: 'Sounds' })).toBeSelected();
    expect(screen.getByText('Add a sound file to play it when a step starts.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Add a sound file' }));
    await waitForSaves();

    expect(screen.getByText('Doorbell')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Play Doorbell' })).toBeOnTheScreen();
    expect(server.ownSoundApi.ownSounds).toMatchObject([{ name: 'Doorbell' }]);
  });

  it('names an added sound after the title inside its file', async () => {
    const bytes = new ArrayBuffer(4);
    const sound = { name: 'track-07.mp3', title: 'Coach whistle', milliseconds: 900, bytes };
    const { user } = await openSoundPage('/sounds', { files: [{ type: 'sound', sound }] });

    await user.press(screen.getByRole('button', { name: 'Add a sound file' }));
    await waitForSaves();

    expect(screen.getByRole('button', { name: 'Play Coach whistle' })).toBeOnTheScreen();
  });

  it('shows a message for a file that is not a sound, and adds nothing', async () => {
    const { user } = await openSoundPage('/sounds', { files: [{ type: 'notASound' }] });

    await user.press(screen.getByRole('button', { name: 'Add a sound file' }));

    expect(
      await screen.findByText('This file is not a sound. Choose another file.')
    ).toBeOnTheScreen();
    expect(screen.queryByLabelText('Sounds')).toBeNull();
  });

  it('lists the sounds in the order of their names', async () => {
    await openSoundPage('/sounds', { names: ['Whistle', 'Boxing bell'] });

    const menus = screen.getAllByRole('button', { name: /^More for / });

    expect(menus[0]).toHaveAccessibleName('More for Boxing bell');
    expect(menus[1]).toHaveAccessibleName('More for Whistle');
  });

  it('plays the sound whose play button you press', async () => {
    const { user, player } = await openSoundPage('/sounds', {
      names: ['Whistle'],
      namesOnDevice: ['Whistle'],
    });

    await user.press(screen.getByRole('button', { name: 'Play Whistle' }));

    expect(player.triedSounds).toEqual([
      { id: whistleId, type: 'ownSound', ownSoundId: whistleId },
    ]);
  });

  it('says that a sound is not on this device, until you choose its file', async () => {
    const { user } = await openSoundPage('/sounds', { names: ['Boxing bell'], files: [doorbell] });
    expect(screen.getByText('Not on this device')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Play Boxing bell' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Choose a file for Boxing bell' }));
    await waitForSaves();

    expect(screen.queryByText('Not on this device')).toBeNull();
    expect(screen.getByRole('button', { name: 'Play Boxing bell' })).toBeOnTheScreen();
  });

  it('replaces the file of a sound, and keeps its name', async () => {
    const { user, ownSoundApi } = await openSoundPage('/sounds', {
      names: ['Whistle'],
      namesOnDevice: ['Whistle'],
      files: [doorbell],
    });

    await user.press(screen.getByRole('button', { name: 'More for Whistle' }));
    await user.press(screen.getByRole('menuitem', { name: 'Choose another file' }));
    await waitForSaves();

    const saved = await ownSoundApi.listOwnSounds(new AbortController().signal);
    expect(saved).toMatchObject([{ name: 'Whistle', fileMilliseconds: 900 }]);
  });

  it('renames a sound, and refuses an empty name', async () => {
    const { server, user } = await openSoundPage('/sounds', { names: ['Whistle'] });
    await user.press(screen.getByRole('button', { name: 'More for Whistle' }));
    await user.press(screen.getByRole('menuitem', { name: 'Rename' }));
    const name = screen.getByDisplayValue('Whistle');

    await user.clear(name);
    await user.press(screen.getByRole('button', { name: 'Save' }));
    const problem = await screen.findByText('Enter a name.');
    expect(problem).toBeOnTheScreen();
    await user.type(name, 'Start');
    await user.press(screen.getByRole('button', { name: 'Save' }));
    await waitForSaves();

    expect(screen.queryByDisplayValue('Start')).toBeNull();
    expect(screen.getByText('Start')).toBeOnTheScreen();
    expect(server.ownSoundApi.ownSounds).toMatchObject([{ name: 'Start' }]);
  });

  it('asks before it removes a sound that a step plays, and "Cancel" keeps it', async () => {
    const playing = toWorkout([{ id: firstItemId, type: 'ownSound', ownSoundId: whistleId }]);
    const { server, user } = await openSoundPage('/sounds', {
      names: ['Whistle'],
      namesOnDevice: ['Whistle'],
      tasks: [playing],
    });

    await user.press(screen.getByRole('button', { name: 'More for Whistle' }));
    await user.press(screen.getByRole('menuitem', { name: 'Remove' }));
    const dialog = await screen.findByLabelText('Remove the sound "Whistle"?');
    expect(
      within(dialog).getByText('You also remove it from 1 step. Your file stays on the device.')
    ).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitForSaves();

    expect(screen.getByText('Whistle')).toBeOnTheScreen();
    expect(server.ownSoundApi.ownSounds).toHaveLength(1);
  });

  it('removes a sound after you confirm', async () => {
    const { server, user } = await openSoundPage('/sounds', { names: ['Whistle', 'Boxing bell'] });

    await user.press(screen.getByRole('button', { name: 'More for Whistle' }));
    await user.press(screen.getByRole('menuitem', { name: 'Remove' }));
    await user.press(await screen.findByRole('button', { name: 'Remove' }));
    await waitForSaves();

    expect(screen.queryByText('Whistle')).toBeNull();
    expect(screen.getByText('Boxing bell')).toBeOnTheScreen();
    expect(server.ownSoundApi.ownSounds).toMatchObject([{ id: bellId }]);
  });
});
