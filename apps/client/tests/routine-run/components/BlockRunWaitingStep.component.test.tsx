import { act, screen, userEvent } from '@testing-library/react-native';

import { timed } from '../../_fixtures/day-timeline/day-pages';
import { openMorning } from '../../_fixtures/routine-run/block-run';
import { toRunnableTask } from '../../_fixtures/routine-run/signed-in-run';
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
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:09');
    const tasks = [toRunnableTask(1, 'Make bed'), toRunnableTask(2, 'Stretch')];
    await openMorning('/tasks', tasks, event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));
    await passSeconds(330);

    await openRunRows(user, 'Next Stretch');

    expect(screen.getByRole('heading', { name: 'Step 2 of 2' })).toBeOnTheScreen();
    expect(getRunRows().map(readRow).at(-1)).toBe('Stretch5 min');
  });

  it('ends the block when you skip its whole task and nothing is left', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:09');
    const tasks = [toRunnableTask(1, 'Make bed'), toRunnableTask(2, 'Stretch')];
    await openMorning('/tasks', tasks, event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));
    await passSeconds(330);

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
