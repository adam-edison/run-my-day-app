import { screen, userEvent } from '@testing-library/react-native';

import { timed } from '../../_fixtures/day-timeline/day-pages';
import { openMorningWithBuffer } from '../../_fixtures/routine-run/block-run';
import { toOneMinuteTask, toRunnableTask } from '../../_fixtures/routine-run/signed-in-run';
import { getCurrentStep, getTimeLeft, passSeconds } from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-28T11:59:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a step that would run into the buffer of its block', () => {
  it('waits with its whole time, a line about the buffer, and the buttons to start, finish, or skip it', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:06');
    const tasks = [toOneMinuteTask(1, 'Make bed'), toRunnableTask(2, 'Stretch')];
    await openMorningWithBuffer(tasks, event);
    await passSeconds(120);

    const bar = screen.getByRole('link', { name: 'Open the run of Morning, Stretch, not started' });
    await user.press(bar);
    await passSeconds(30);

    const step = getCurrentStep();
    expect(step.getByRole('heading', { name: 'Stretch' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent('5:00');
    expect(step.getByText('Not started')).toBeOnTheScreen();
    expect(
      step.getByLabelText('Morning ends in 4 min, with a buffer of 1 min, this needs 5 min')
    ).toBeOnTheScreen();
    for (const name of ['Start', 'Done', 'Skip', 'Open the step']) {
      expect(step.getByRole('button', { name })).toBeOnTheScreen();
    }
  });

  it('counts down after you press Start', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:06');
    const tasks = [toOneMinuteTask(1, 'Make bed'), toRunnableTask(2, 'Stretch')];
    await openMorningWithBuffer(tasks, event);
    await passSeconds(120);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));

    await user.press(screen.getByRole('button', { name: 'Start' }));
    await passSeconds(31);

    expect(getTimeLeft()).toHaveTextContent('4:30');
    expect(screen.queryByText('Not started')).toBeNull();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
  });

  it('starts the next step after Skip', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:06');
    const tasks = [
      toOneMinuteTask(1, 'Make bed'),
      toRunnableTask(2, 'Stretch'),
      toOneMinuteTask(3, 'Vitamins'),
    ];
    await openMorningWithBuffer(tasks, event);
    await passSeconds(120);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));

    await user.press(screen.getByRole('button', { name: 'Skip' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Vitamins' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent('1:00');
  });
});
