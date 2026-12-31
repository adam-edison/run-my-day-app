import { screen, userEvent, within } from '@testing-library/react-native';

import { openMorningRun } from '../../_fixtures/routine-run/run-screen';
import {
  pressAt,
  pressInBrowserAt,
  pressWithKeyboardAt,
  readCurrentStep,
  touchAndHandleLate,
} from '../../_fixtures/routine-run/press-times';
import { openTimedRun, toRunTask } from '../../_fixtures/routine-run/timed-run';
import { toRoutine, toTask } from '../../_fixtures/routine/routine-editor';

afterEach(() => {
  jest.useRealTimers();
});

describe('fast presses during a run', () => {
  it('shows the next step with its time and working buttons right after Done', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-21T12:00:00.000Z') });
    const user = userEvent.setup();
    const tasks = [toRunTask('Dishes'), toRunTask('Counters')];
    await openTimedRun([toRoutine('morning', 'Morning routine', tasks)], tasks);

    await user.press(screen.getByRole('button', { name: 'Done' }));

    const panel = within(screen.getByLabelText('Current step'));
    expect(panel.getByRole('heading', { name: 'Counters' })).toBeOnTheScreen();
    expect(panel.getByRole('timer', { name: 'Time left' })).toHaveTextContent('5:00');

    for (const name of ['Done', 'Pause', 'Skip']) {
      expect(panel.getByRole('button', { name })).toBeEnabled();
    }
  });

  it('finishes one step when you press Done twice, 200 ms apart, and the next one a second later', async () => {
    const { taskApi } = await openMorningRun(toTask('shower', 'Shower', [5, 10, 15]));
    const markStepDone = jest.spyOn(taskApi, 'markStepDone');

    await pressAt('Done', 5000);
    await pressAt('Done', 5200);
    const afterDoublePress = readCurrentStep();
    await pressAt('Done', 6000);

    expect(afterDoublePress).toBe('Step 2');
    expect(readCurrentStep()).toBe('Step 3');
    expect(markStepDone).toHaveBeenCalledTimes(2);
  });

  it('skips one step when you press Skip twice, 200 ms apart', async () => {
    await openMorningRun(toTask('shower', 'Shower', [5, 10, 15]));

    await pressAt('Skip', 5000);
    await pressAt('Skip', 5200);

    expect(readCurrentStep()).toBe('Step 2');
  });

  it('keeps the first step of the next task when you press Done 200 ms after Skip the whole task', async () => {
    const tasks = [toRunTask('Dishes'), toRunTask('Counters'), toRunTask('Floor')];
    await openTimedRun([toRoutine('morning', 'Morning routine', tasks)], tasks);

    await pressAt('More', 4000);
    await pressAt('Skip the whole task', 5000, 'menuitem');
    await pressAt('Done', 5200);

    const panel = within(screen.getByLabelText('Current step'));
    expect(panel.getByRole('heading', { name: 'Counters' })).toBeOnTheScreen();
  });

  it('skips the whole task from the keyboard, where the event holds no touch', async () => {
    const tasks = [toRunTask('Dishes'), toRunTask('Counters')];
    await openTimedRun([toRoutine('morning', 'Morning routine', tasks)], tasks);

    await pressAt('More', 4000);
    await pressWithKeyboardAt('Skip the whole task', 5000);

    const panel = within(screen.getByLabelText('Current step'));
    expect(panel.getByRole('heading', { name: 'Counters' })).toBeOnTheScreen();
  });

  it('counts two touches 600 ms apart when the app handles both late, in the same moment', async () => {
    await openMorningRun(toTask('shower', 'Shower', [5, 10, 15]));

    await touchAndHandleLate('Done', { touchedAt: 5000, handledAt: 7000 });
    await touchAndHandleLate('Done', { touchedAt: 5600, handledAt: 7001 });

    expect(readCurrentStep()).toBe('Step 3');
  });

  it('takes the time of a press from the browser event, which has no touch time', async () => {
    await openMorningRun(toTask('shower', 'Shower', [5, 10, 15]));

    await pressInBrowserAt('Done', 5000);
    await pressInBrowserAt('Done', 5299);
    const afterEarlyPress = readCurrentStep();
    await pressInBrowserAt('Done', 5300);

    expect(afterEarlyPress).toBe('Step 2');
    expect(readCurrentStep()).toBe('Step 3');
  });
});
