import { act, fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import { AnnouncementPlayerFake } from '../../_fakes/announcement/announcement-player.fake';
import { openDefaultSoundPage } from '../../_fixtures/announcement/default-sound-page';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the volume of the voice on the announcements page', () => {
  it('is 100% until you change it', async () => {
    await openDefaultSoundPage();

    const slider = screen.getByLabelText('Voice volume');
    expect(screen.getByText('Voice volume')).toBeOnTheScreen();
    expect(slider).toHaveAccessibilityValue({ min: 0, max: 100, now: 100 });
  });

  it('changes with the slider, reaches the player, and leaves the default sound at 100%', async () => {
    const { player } = await openDefaultSoundPage();
    const slider = screen.getByLabelText('Voice volume');

    await act(async () =>
      fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } })
    );

    expect(await screen.findByText('95%')).toBeOnTheScreen();
    await waitFor(() => expect(player.volumes).toEqual({ voice: 95, defaultSound: 100 }));
  });

  it('plays the test sentence when you press the play button', async () => {
    const { user, player } = await openDefaultSoundPage();

    await user.press(screen.getByRole('button', { name: 'Play the voice' }));

    expect(player.triedSounds).toEqual([
      { type: 'testSentence', address: '/sounds/voice-volume.wav' },
    ]);
  });

  it('plays the test sentence while a run is paused, and the run stays paused', async () => {
    const announcementPlayer = new AnnouncementPlayerFake();
    const shower = toTask('shower', 'Shower', [10]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([routine], [shower], { announcementPlayer });
    const user = userEvent.setup();
    await openTasks(clients, '/routines/morning/run');
    await user.press(await screen.findByRole('button', { name: 'Pause' }));
    await testRouter.push('/settings/announcements');

    await user.press(await screen.findByRole('button', { name: 'Play the voice' }));

    expect(announcementPlayer.triedSounds).toHaveLength(1);
    expect(
      screen.getByRole('link', { name: /^Open the run of Morning routine, .*, paused$/ })
    ).toBeOnTheScreen();
  });
});
