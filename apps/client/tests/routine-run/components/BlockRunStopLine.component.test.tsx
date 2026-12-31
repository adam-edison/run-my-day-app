import { act, screen, userEvent } from '@testing-library/react-native';

import { timed } from '../../_fixtures/day-timeline/day-pages';
import {
  noticeCalendarChange,
  openMorning,
  openMorningWithBuffer,
} from '../../_fixtures/routine-run/block-run';
import { toOneMinuteTask, toRunnableTask } from '../../_fixtures/routine-run/signed-in-run';
import { getCurrentStep, passSeconds } from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-28T11:59:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a step that needs more time than its block has left', () => {
  it('counts down with every button, and has a line with the end of the block', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:05');
    const tasks = [toOneMinuteTask(1, 'Make bed'), toRunnableTask(2, 'Stretch')];
    await openMorning('/tasks', tasks, event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));
    const lineBefore = screen.queryByLabelText(/^Morning ends in/);
    await passSeconds(60);

    const step = getCurrentStep();

    expect(lineBefore).toBeNull();
    expect(step.getByRole('heading', { name: 'Stretch' })).toBeOnTheScreen();
    expect(step.getByLabelText('Morning ends in 3 min, this needs 5 min')).toBeOnTheScreen();
    for (const name of ['Done', 'Pause', 'Skip', 'Open the step']) {
      expect(step.getByRole('button', { name })).toBeOnTheScreen();
    }
  });

  it('starts before a buffer too, with a line that names the buffer', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:06');
    const tasks = [toOneMinuteTask(1, 'Make bed'), toRunnableTask(2, 'Stretch')];
    await openMorningWithBuffer(tasks, event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));

    await passSeconds(60);

    const step = getCurrentStep();
    expect(step.getByRole('heading', { name: 'Stretch' })).toBeOnTheScreen();
    expect(
      step.getByLabelText('Morning ends in 4 min, with a buffer of 1 min, this needs 5 min')
    ).toBeOnTheScreen();
    for (const name of ['Done', 'Pause', 'Skip', 'Open the step']) {
      expect(step.getByRole('button', { name })).toBeOnTheScreen();
    }
  });

  it('starts the next step after Skip', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:05');
    const tasks = [
      toOneMinuteTask(1, 'Make bed'),
      toRunnableTask(2, 'Stretch'),
      toOneMinuteTask(3, 'Vitamins'),
    ];
    await openMorning('/tasks', tasks, event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));
    await passSeconds(60);

    await user.press(screen.getByRole('button', { name: 'Skip' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Vitamins' })).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^Morning ends in/)).toBeNull();
  });

  it('loses the line when the event gets longer', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:05');
    const tasks = [toOneMinuteTask(1, 'Make bed'), toRunnableTask(2, 'Stretch')];
    const day = await openMorning('/tasks', tasks, event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));
    await passSeconds(60);
    const lineBefore = screen.queryByLabelText(/^Morning ends in/);

    await noticeCalendarChange(day, [timed('Morning', '2026-12-28T12:00', '2026-12-28T12:30')]);

    expect(lineBefore).not.toBeNull();
    expect(screen.queryByLabelText(/^Morning ends in/)).toBeNull();
    expect(getCurrentStep().getByRole('heading', { name: 'Stretch' })).toBeOnTheScreen();
  });
});

describe('a block without a connection', () => {
  it('starts from an event that was read earlier', async () => {
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T13:00');
    const { server } = await openMorning('/tasks', [toRunnableTask(1, 'Make bed')], event);
    await act(async () => server.connectionEvents.change(false));

    await passSeconds(60);

    expect(
      screen.getByRole('link', { name: /^Open the run of Morning, Make bed, / })
    ).toBeOnTheScreen();
  });
});
