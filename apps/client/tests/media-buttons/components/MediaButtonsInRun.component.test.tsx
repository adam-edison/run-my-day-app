import { act, screen, userEvent } from '@testing-library/react-native';

import { openMediaRun, pressKey } from '../../_fixtures/media-buttons/media-button-run';
import { getCurrentStep } from '../../_fixtures/routine-run/timed-run';

describe('media buttons during a run', () => {
  it('shows the step, the time left, and the routine in the notification', async () => {
    const { mediaSession } = await openMediaRun();

    expect(mediaSession.notification).toMatchObject({
      title: 'Step 1',
      text: '5:00 left · Morning routine',
      lengthSeconds: 300,
      playedSeconds: 0,
    });
  });

  it('pauses the run with play/pause, says "Paused", keeps the sound, and resumes with the next press', async () => {
    const { mediaSession } = await openMediaRun();

    await pressKey(mediaSession, 'playPause');
    const resume = screen.queryByRole('button', { name: 'Resume' });
    const { notification, isPlaying } = mediaSession;
    await pressKey(mediaSession, 'playPause');

    expect(resume).not.toBeNull();
    expect(notification?.text).toBe('Paused · Morning routine');
    expect(isPlaying).toBe(true);
    expect(mediaSession.starts).toBe(1);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
  });

  it('marks the step done with next track, also during a pause', async () => {
    const { mediaSession } = await openMediaRun();
    await pressKey(mediaSession, 'playPause');

    await pressKey(mediaSession, 'nextTrack');

    expect(getCurrentStep().getAllByText('Step 2')).not.toHaveLength(0);
    expect(mediaSession.notification?.text).toBe('20:00 left · Morning routine');
  });

  it('adds 1 min with previous track', async () => {
    const { mediaSession } = await openMediaRun();

    await pressKey(mediaSession, 'previousTrack');

    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent('6:00');
  });

  it('skips the step with fast forward', async () => {
    const { mediaSession } = await openMediaRun();

    await pressKey(mediaSession, 'fastForward');

    expect(getCurrentStep().getAllByText('Step 2')).not.toHaveLength(0);
  });

  it('skips the whole task with a button set to it', async () => {
    const { mediaSession } = await openMediaRun({ rewind: { type: 'skipTask' } });

    await pressKey(mediaSession, 'rewind');

    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent('10:00');
  });

  it('pauses for 10 min with a button set to it', async () => {
    const { mediaSession } = await openMediaRun({
      rewind: { type: 'pauseForSetTime', lengthSeconds: 600 },
    });

    await pressKey(mediaSession, 'rewind');

    expect(screen.getByText('Paused, resumes in 10:00')).toBeOnTheScreen();
  });

  it('stops the run at once, without a question, and removes the sound and the notification', async () => {
    const { mediaSession } = await openMediaRun({ rewind: { type: 'stopRun' } });

    await pressKey(mediaSession, 'rewind');

    expect(await screen.findByText('Morning routine stopped')).toBeOnTheScreen();
    expect(screen.queryByRole('dialog')).not.toBeOnTheScreen();
    expect(mediaSession).toMatchObject({ isPlaying: false, notification: null, offered: [] });
  });

  it('lets the screen turn off with a button set to it, and keeps it on with the next press', async () => {
    const { mediaSession, screenWakeLock } = await openMediaRun({
      rewind: { type: 'toggleScreenOn' },
    });

    await pressKey(mediaSession, 'rewind');
    const eventsAfterFirst = [...screenWakeLock.events];
    await pressKey(mediaSession, 'rewind');

    expect(eventsAfterFirst).toEqual(['taken 1', 'released 1']);
    expect(screenWakeLock.events).toEqual(['taken 1', 'released 1', 'taken 2']);
  });

  it('leaves the screen free to turn off on the run page when the button was pressed while the run was minimized', async () => {
    const { mediaSession, screenWakeLock } = await openMediaRun({
      rewind: { type: 'toggleScreenOn' },
    });
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));

    await pressKey(mediaSession, 'rewind');
    await user.press(await screen.findByRole('link', { name: /^Open the run of / }));

    expect(await screen.findByRole('button', { name: 'Done' })).toBeOnTheScreen();
    expect(screenWakeLock.events).toEqual(['taken 1', 'released 1']);
  });

  it('closes the question of the Stop button when a media button stops the run', async () => {
    const { mediaSession } = await openMediaRun({ rewind: { type: 'stopRun' } });
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await user.press(screen.getByRole('button', { name: 'Stop' }));
    const question = screen.queryByLabelText('Stop Morning routine?');

    await pressKey(mediaSession, 'rewind');

    expect(question).not.toBeNull();
    expect(await screen.findByText('Morning routine stopped')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Stop Morning routine?')).not.toBeOnTheScreen();
  });

  it('changes nothing with a button set to do nothing, and leaves it out of the notification', async () => {
    const { mediaSession } = await openMediaRun({ playPause: { type: 'doNothing' } });

    await pressKey(mediaSession, 'playPause');
    await pressKey(mediaSession, 'rewind');

    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(getCurrentStep().getAllByText('Step 1')).not.toHaveLength(0);
    expect(mediaSession.offered).toEqual([
      'playPause',
      'nextTrack',
      'previousTrack',
      'fastForward',
    ]);
  });

  it('uses a new choice at the next press, also while the run is minimized', async () => {
    const { clients, mediaSession, mediaButtonsApi } = await openMediaRun();
    await userEvent.setup().press(screen.getByRole('button', { name: 'Minimize routine' }));

    await mediaButtonsApi.saveMediaButton({ button: 'rewind', action: { type: 'skipStep' } });
    await act(async () => clients.deviceData.notify('mediaButtonsSaved'));
    await pressKey(mediaSession, 'rewind');

    expect(mediaSession.notification?.title).toBe('Step 2');
  });

  it('removes the sound and the notification when the last step is done', async () => {
    const { mediaSession } = await openMediaRun();

    await pressKey(mediaSession, 'nextTrack');
    await pressKey(mediaSession, 'nextTrack');
    await pressKey(mediaSession, 'nextTrack');

    expect(await screen.findByText('Morning routine complete')).toBeOnTheScreen();
    expect(mediaSession).toMatchObject({ isPlaying: false, notification: null });
  });

  it('keeps the first actions when the choices cannot be read', async () => {
    const { clients, mediaSession, mediaButtonsApi } = await openMediaRun();
    mediaButtonsApi.isFailing = true;
    await act(async () => clients.deviceData.notify('copyReplaced'));

    await pressKey(mediaSession, 'nextTrack');

    expect(getCurrentStep().getAllByText('Step 2')).not.toHaveLength(0);
  });
});
