import { screen, userEvent, within } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import {
  getCurrentStep,
  getTimeLeft,
  openAppAgain,
  openPauseWindow,
  openTimedRun,
  passSeconds,
  pauseFor,
  toRunTask,
} from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a run that changes behind an open window', () => {
  it('pauses the step that plays when the length is confirmed, and closes the window when the run ends', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const dishes = toRunTask('Dishes');
    const counters = toRunTask('Counters');
    const morning = toRoutine('morning', 'Morning routine', [dishes, counters]);
    await openTimedRun([morning], [dishes, counters]);
    const behindStep = await openPauseWindow(user);
    await passSeconds(300);
    await user.press(behindStep.getByRole('button', { name: '9' }));
    await user.press(behindStep.getByRole('button', { name: 'Pause' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Counters' })).toBeOnTheScreen();
    expect(getCurrentStep().getByText('Paused, resumes in 0:09')).toBeOnTheScreen();

    const behindPause = await openPauseWindow(user);
    await passSeconds(10);
    await user.press(behindPause.getByRole('button', { name: '7' }));
    await user.press(behindPause.getByRole('button', { name: 'Pause' }));

    expect(getCurrentStep().getByText('Paused, resumes in 0:07')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Resume' }));
    await openPauseWindow(user);
    await passSeconds(300);

    expect(screen.getByText('Morning routine complete')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Pause for')).not.toBeOnTheScreen();
  });

  it('keeps the Stop question open when a timed pause ends behind it, and then goes on or stops', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const shower = toRunTask('Shower');
    await openTimedRun([toRoutine('morning', 'Morning routine', [shower])], [shower]);
    await pauseFor(user, '1000');
    await user.press(screen.getByRole('button', { name: 'Stop' }));
    await passSeconds(600);
    const question = within(screen.getByLabelText('Stop Morning routine?'));

    expect(screen.queryByRole('button', { name: 'Resume' })).not.toBeOnTheScreen();

    await user.press(question.getByRole('button', { name: 'Keep running' }));
    await passSeconds(60);

    expect(getTimeLeft()).toHaveTextContent(/^(4:00|3:59)$/);

    await user.press(screen.getByRole('button', { name: 'Pause' }));

    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Stop Morning routine?')).not.toBeOnTheScreen();

    await pauseFor(user, '1000');
    await user.press(screen.getByRole('button', { name: 'Stop' }));
    await passSeconds(600);
    const secondQuestion = within(screen.getByLabelText('Stop Morning routine?'));
    await user.press(secondQuestion.getByRole('button', { name: 'Stop' }));

    expect(await screen.findByText('Morning routine stopped')).toBeOnTheScreen();
  });

  it('leaves the run going when the X, Back, or a new start of the app closes the window', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const shower = toRunTask('Shower');
    const { clients } = await openTimedRun(
      [toRoutine('morning', 'Morning routine', [shower])],
      [shower]
    );
    await user.press(screen.getByRole('button', { name: 'More' }));

    expect(screen.getAllByRole('menuitem').map(item => item.props.accessibilityLabel)).toEqual([
      'Pause for a set time',
      'Skip the whole task',
    ]);

    await user.press(screen.getByRole('menuitem', { name: 'Pause for a set time' }));
    const pauseWindow = within(await screen.findByLabelText('Pause for'));
    await user.press(pauseWindow.getByRole('button', { name: '7' }));

    expect(pauseWindow.getByLabelText('Length')).toHaveDisplayValue('00h 00m 07s');

    await user.press(pauseWindow.getByRole('button', { name: 'Close' }));

    expect(screen.queryByLabelText('Pause for')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();

    await openPauseWindow(user);
    await openAppAgain(clients, '/routines/morning/run');

    expect(await screen.findByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Pause for')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));
    await user.press(await screen.findByRole('link', { name: /^Open the run of / }));
    await openPauseWindow(user);
    await testRouter.back('/routines');

    expect(screen.queryByLabelText('Pause for')).not.toBeOnTheScreen();
    expect(screen.getByRole('link', { name: /^Open the run of / })).toHaveTextContent(
      /(5:00|4:5\d)$/
    );
  });
});
