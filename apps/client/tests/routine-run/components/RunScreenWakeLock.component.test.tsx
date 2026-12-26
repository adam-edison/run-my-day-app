import { act, screen, userEvent } from '@testing-library/react-native';

import { ScreenWakeLockFake } from '../../_fakes/screen-wake-lock/screen-wake-lock.fake';
import {
  findKeepAwakeSwitch,
  isKeepAwakeOn,
  openShowerRun,
} from '../../_fixtures/routine-run/run-screen';
import { pauseFor } from '../../_fixtures/routine-run/timed-run';

const refusal = 'The app could not keep the screen on, so it may turn off during this run.';

describe('screen wake lock on the run screen', () => {
  it('keeps the screen on from the run start, and lets it turn off for good when the run ends', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    await openShowerRun(screenWakeLock);
    const eventsWhileRunning = [...screenWakeLock.events];

    await userEvent.setup().press(screen.getByRole('button', { name: 'Done' }));

    expect(await screen.findByText('Morning routine complete')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Keep screen awake' })).not.toBeOnTheScreen();
    await act(async () => screenWakeLock.showPage());

    expect({ eventsWhileRunning, eventsAtTheEnd: screenWakeLock.events }).toEqual({
      eventsWhileRunning: ['taken 1'],
      eventsAtTheEnd: ['taken 1', 'released 1'],
    });
  });

  it('keeps the screen on during both kinds of pause while the light bulb is on, and lets it turn off once the light bulb is off', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    const user = userEvent.setup();
    await openShowerRun(screenWakeLock);

    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await pauseFor(user, '1000');
    expect(screen.getByText(/^Paused, resumes in /)).toBeOnTheScreen();
    const eventsWhilePaused = [...screenWakeLock.events];
    await user.press(screen.getByRole('button', { name: 'Keep screen awake' }));
    await user.press(await findKeepAwakeSwitch());

    expect(eventsWhilePaused).toEqual(['taken 1']);
    expect(screenWakeLock.events).toEqual(['taken 1', 'released 1']);
  });

  it('lets the screen turn off when the run screen is minimized mid-run', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    await openShowerRun(screenWakeLock);

    await userEvent.setup().press(screen.getByRole('button', { name: 'Minimize routine' }));

    expect(await screen.findByText('Morning routine')).toBeOnTheScreen();
    expect(screenWakeLock.events).toEqual(['taken 1', 'released 1']);
  });

  it('keeps the screen on while the page of steps is open', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    await openShowerRun(screenWakeLock);

    await userEvent.setup().press(screen.getByRole('button', { name: 'All steps' }));

    expect(await screen.findByLabelText('Steps in this run')).toBeOnTheScreen();
    expect(screenWakeLock.events).toEqual(['taken 1']);
  });

  it('keeps the screen on again when the page is shown again during the run', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    await openShowerRun(screenWakeLock);

    await act(async () => screenWakeLock.showPage());

    expect(screenWakeLock.events).toEqual(['taken 1', 'taken 2', 'released 1']);
  });

  it('lets the screen turn off when the switch in the light bulb menu is pressed, and keeps it on when pressed again', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    const user = userEvent.setup();
    await openShowerRun(screenWakeLock);
    await user.press(screen.getByRole('button', { name: 'Keep screen awake' }));
    const wasOn = await isKeepAwakeOn();
    expect(
      screen.getByText('When this is off, the screen may turn off during the run.')
    ).toBeOnTheScreen();

    await user.press(await findKeepAwakeSwitch());
    const eventsWhenOff = [...screenWakeLock.events];
    const isOnWhenOff = await isKeepAwakeOn();
    await user.press(await findKeepAwakeSwitch());

    expect({ wasOn, isOnWhenOff, eventsWhenOff }).toEqual({
      wasOn: true,
      isOnWhenOff: false,
      eventsWhenOff: ['taken 1', 'released 1'],
    });
    expect(await isKeepAwakeOn()).toBe(true);
    expect(screenWakeLock.events).toEqual(['taken 1', 'released 1', 'taken 2']);
  });

  it('leaves the screen free to turn off when the page is shown again after the switch was turned off', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    const user = userEvent.setup();
    await openShowerRun(screenWakeLock);
    await user.press(screen.getByRole('button', { name: 'Keep screen awake' }));
    await user.press(await findKeepAwakeSwitch());

    await act(async () => screenWakeLock.showPage());

    expect(screenWakeLock.events).toEqual(['taken 1', 'released 1']);
  });

  it('says in the menu that the screen may turn off after a refusal, and keeps it on when the switch is pressed and the browser then allows it', async () => {
    const screenWakeLock = new ScreenWakeLockFake(true);
    const user = userEvent.setup();
    await openShowerRun(screenWakeLock);
    expect(screen.queryByText(refusal)).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Keep screen awake' }));

    expect(await screen.findByText(refusal)).toBeOnTheScreen();
    expect(await isKeepAwakeOn()).toBe(false);

    screenWakeLock.isRefusing = false;
    await user.press(await findKeepAwakeSwitch());

    expect(await isKeepAwakeOn()).toBe(true);
    expect(screen.queryByText(refusal)).not.toBeOnTheScreen();
    expect(screenWakeLock.events).toEqual(['refused', 'taken 1']);
  });

  it('turns the switch off and says so in the menu when the browser refuses after the page is shown again', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    await openShowerRun(screenWakeLock);

    screenWakeLock.isRefusing = true;
    await act(async () => screenWakeLock.showPage());
    await userEvent.setup().press(screen.getByRole('button', { name: 'Keep screen awake' }));

    expect(await screen.findByText(refusal)).toBeOnTheScreen();
    expect(await isKeepAwakeOn()).toBe(false);
    expect(screenWakeLock.events).toEqual(['taken 1', 'refused', 'released 1']);
  });

  it('still finishes the routine when the browser refuses to keep the screen on', async () => {
    const screenWakeLock = new ScreenWakeLockFake(true);
    await openShowerRun(screenWakeLock);

    await userEvent.setup().press(screen.getByRole('button', { name: 'Done' }));

    expect(await screen.findByText('Morning routine complete')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Keep screen awake' })).not.toBeOnTheScreen();
    expect(screenWakeLock.events).toEqual(['refused']);
  });
});
