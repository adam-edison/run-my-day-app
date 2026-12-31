import { act, screen, userEvent, within } from '@testing-library/react-native';

import { timed } from '../../_fixtures/day-timeline/day-pages';
import { openMorning } from '../../_fixtures/routine-run/block-run';
import { toOneMinuteTask, toRunnableTask } from '../../_fixtures/routine-run/signed-in-run';
import {
  getRunRows,
  openRunRows,
  passSeconds,
  readRow,
} from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-28T11:59:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a step that does not fit before the end of its block', () => {
  it('shows its whole time in the list of steps', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:05');
    const tasks = [toOneMinuteTask(1, 'Make bed'), toRunnableTask(2, 'Stretch')];
    await openMorning('/tasks', tasks, event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));
    await passSeconds(60);

    await openRunRows(user, 'Next Stretch');

    expect(screen.getByRole('heading', { name: 'Step 2 of 2' })).toBeOnTheScreen();
    expect(getRunRows().map(readRow).at(-1)).toBe('Stretch5 min');
  });

  it('lists the steps that are left in the routine, and opens the one that does not fit', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:05');
    const stretch = toRunnableTask(2, 'Stretch');
    const tasks = [toOneMinuteTask(1, 'Make bed'), stretch, toRunnableTask(3, 'Vitamins')];
    await openMorning('/tasks', tasks, event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));
    await passSeconds(60);

    const list = screen.getByLabelText('Left in Morning routine');
    const rows = within(list).getAllByRole('link');
    await user.press(screen.getByRole('button', { name: 'Open the step' }));

    expect(rows[0]).toHaveTextContent(/^Stretch.*5 min$/);
    expect(rows[1]).toHaveTextContent(/^Vitamins.*5 min$/);
    expect(screen).toHavePathname(`/tasks/${stretch.id}/steps/${stretch.steps[0]?.id}`);
  });

  it('names the task of a step that has another title', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:05');
    const stretch = toRunnableTask(2, 'Stretch');
    const steps = stretch.steps.map(step => ({ ...step, title: 'Touch toes' }));
    await openMorning('/tasks', [toOneMinuteTask(1, 'Make bed'), { ...stretch, steps }], event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));
    await passSeconds(60);

    const panel = screen.getByLabelText('Step that does not fit');

    expect(within(panel).getByRole('heading', { name: 'Touch toes' })).toBeOnTheScreen();
    expect(within(panel).getByText('Stretch')).toBeOnTheScreen();
    expect(within(panel).getByText('Stretch · 5 min')).toBeOnTheScreen();
  });

  it('opens another step that is left when you press its row', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:05');
    const vitamins = toRunnableTask(3, 'Vitamins');
    const tasks = [toOneMinuteTask(1, 'Make bed'), toRunnableTask(2, 'Stretch'), vitamins];
    await openMorning('/tasks', tasks, event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));
    await passSeconds(60);

    const list = screen.getByLabelText('Left in Morning routine');
    await user.press(within(list).getByRole('link', { name: /^Vitamins/ }));

    expect(screen).toHavePathname(`/tasks/${vitamins.id}/steps/${vitamins.steps[0]?.id}`);
  });

  it('ends the block when you skip its whole task and nothing is left', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:05');
    const tasks = [toOneMinuteTask(1, 'Make bed'), toRunnableTask(2, 'Stretch')];
    await openMorning('/tasks', tasks, event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));
    await passSeconds(60);

    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Skip the whole task' }));

    expect(screen.getByText('Morning ended')).toBeOnTheScreen();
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
