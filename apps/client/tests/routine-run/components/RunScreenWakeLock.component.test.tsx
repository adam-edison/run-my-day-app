import { act, fireEvent, screen, userEvent } from '@testing-library/react-native';

import { ScreenWakeLockFake } from '../../_fakes/screen-wake-lock/screen-wake-lock.fake';
import { getOnlyHostElement } from '../../_fixtures/host-element';
import { openShowerRun } from '../../_fixtures/routine-run/run-screen';

describe('screen wake lock on the run screen', () => {
  it('keeps the screen on from the run start and lets it turn off when the run ends', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    await openShowerRun(screenWakeLock);
    const eventsWhileRunning = [...screenWakeLock.events];

    expect(screen.getByRole('button', { name: 'Keep screen awake' })).toHaveProp(
      'aria-pressed',
      true
    );

    await userEvent.setup().press(screen.getByRole('button', { name: 'Done' }));

    expect(await screen.findByText('Morning routine complete')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Keep screen awake' })).not.toBeOnTheScreen();
    expect({ eventsWhileRunning, eventsAtTheEnd: screenWakeLock.events }).toEqual({
      eventsWhileRunning: ['taken 1'],
      eventsAtTheEnd: ['taken 1', 'released 1'],
    });
  });

  it('lets the screen turn off when the run screen is minimized mid-run', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    await openShowerRun(screenWakeLock);

    await userEvent.setup().press(screen.getByRole('button', { name: 'Minimize routine' }));

    expect(await screen.findByText('Morning routine')).toBeOnTheScreen();
    expect(screenWakeLock.events).toEqual(['taken 1', 'released 1']);
  });

  it('keeps the screen on again when the page is shown again during the run', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    await openShowerRun(screenWakeLock);

    await act(async () => screenWakeLock.showPage());

    expect(screenWakeLock.events).toEqual(['taken 1', 'taken 2', 'released 1']);
  });

  it('lets the screen turn off when Keep screen awake is pressed, and keeps it on when pressed again', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    const user = userEvent.setup();
    await openShowerRun(screenWakeLock);

    await user.press(screen.getByRole('button', { name: 'Keep screen awake' }));
    const offState = {
      isPressed: screen.getByRole('button', { name: 'Keep screen awake' }).props['aria-pressed'],
      events: [...screenWakeLock.events],
    };
    await user.press(screen.getByRole('button', { name: 'Keep screen awake' }));

    expect(offState).toEqual({ isPressed: false, events: ['taken 1', 'released 1'] });
    expect(screen.getByRole('button', { name: 'Keep screen awake' })).toHaveProp(
      'aria-pressed',
      true
    );
    expect(screenWakeLock.events).toEqual(['taken 1', 'released 1', 'taken 2']);
  });

  it('leaves the screen free to turn off when the page is shown again after Keep screen awake was turned off', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    await openShowerRun(screenWakeLock);
    await userEvent.setup().press(screen.getByRole('button', { name: 'Keep screen awake' }));

    await act(async () => screenWakeLock.showPage());

    expect(screenWakeLock.events).toEqual(['taken 1', 'released 1']);
  });

  it('shows Keep screen awake off with an info button that opens an explanation of a refusal and closes it on a close request', async () => {
    const screenWakeLock = new ScreenWakeLockFake(true);
    const user = userEvent.setup();
    const message = 'The app could not keep the screen on, so it may turn off during this run.';
    await openShowerRun(screenWakeLock);

    const info = await screen.findByRole('button', { name: 'Why the screen may turn off' });
    const isShownBeforePress = screen.queryByText(message) !== null;
    await user.press(info);
    const isShownAfterPress = screen.queryByText(message) !== null;
    const popover = getOnlyHostElement(node => typeof node.props.onRequestClose === 'function');
    await fireEvent(popover, 'requestClose');

    expect(screen.getByRole('button', { name: 'Keep screen awake' })).toHaveProp(
      'aria-pressed',
      false
    );
    expect({ isShownBeforePress, isShownAfterPress }).toEqual({
      isShownBeforePress: false,
      isShownAfterPress: true,
    });
    expect(screen.queryByText(message)).not.toBeOnTheScreen();
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  });

  it('keeps the screen on and hides the info button when Keep screen awake is pressed after a refusal and the browser then allows it', async () => {
    const screenWakeLock = new ScreenWakeLockFake(true);
    await openShowerRun(screenWakeLock);
    await screen.findByRole('button', { name: 'Why the screen may turn off' });

    screenWakeLock.isRefusing = false;
    await userEvent.setup().press(screen.getByRole('button', { name: 'Keep screen awake' }));

    expect(screen.getByRole('button', { name: 'Keep screen awake' })).toHaveProp(
      'aria-pressed',
      true
    );
    expect(
      screen.queryByRole('button', { name: 'Why the screen may turn off' })
    ).not.toBeOnTheScreen();
    expect(screenWakeLock.events).toEqual(['refused', 'taken 1']);
  });

  it('turns Keep screen awake off and shows the info button when the browser refuses after the page is shown again', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    await openShowerRun(screenWakeLock);

    screenWakeLock.isRefusing = true;
    await act(async () => screenWakeLock.showPage());

    expect(screen.getByRole('button', { name: 'Keep screen awake' })).toHaveProp(
      'aria-pressed',
      false
    );
    expect(screen.getByRole('button', { name: 'Why the screen may turn off' })).toBeOnTheScreen();
    expect(screenWakeLock.events).toEqual(['taken 1', 'refused', 'released 1']);
  });
});
