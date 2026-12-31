import { screen, userEvent } from '@testing-library/react-native';

import { timed } from '../../_fixtures/day-timeline/day-pages';
import { watchAppState } from '../../_fixtures/app-state';
import {
  morningBlockId,
  noticeCalendarChange,
  openBlockApp,
  openBlockDay,
  openMorning,
} from '../../_fixtures/routine-run/block-run';
import { toRunnableTask } from '../../_fixtures/routine-run/signed-in-run';
import { finishSteps, getCurrentStep, passSeconds } from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-28T11:59:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the run of a block', () => {
  it('starts "Morning" in the run bar at 07:00 without leaving the Tasks page', async () => {
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T13:00');
    await openMorning('/tasks', [toRunnableTask(1, 'Make bed')], event);
    const barBefore = screen.queryByRole('link', { name: /^Open the run of / });

    await passSeconds(60);

    expect(barBefore).toBeNull();
    expect(
      screen.getByRole('link', { name: /^Open the run of Morning, Make bed, / })
    ).toBeOnTheScreen();
    expect(screen).toHavePathname('/tasks');
  });

  it('shows the name and the end of the block, and has no Stop during a pause', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T13:00');
    await openMorning('/tasks', [toRunnableTask(1, 'Make bed')], event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));

    await user.press(screen.getByRole('button', { name: 'Pause' }));

    expect(screen).toHavePathname(`/blocks/${morningBlockId}/run`);
    expect(screen.getByRole('heading', { name: 'Morning' })).toBeOnTheScreen();
    expect(screen.getByText('ends 08:00')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull();
  });

  it('shows the new end of the event, and ends when the event is deleted', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T13:00');
    const day = await openMorning('/tasks', [toRunnableTask(1, 'Make bed')], event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));

    const shorter = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:30');
    await noticeCalendarChange(day, [shorter]);
    const newEnd = screen.queryByText('ends 07:30');
    await noticeCalendarChange(day, []);

    expect(newEnd).not.toBeNull();
    expect(screen.getByText('Morning ended')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Back to blocks' })).toBeOnTheScreen();
  });

  it('names the step that does not fit and the time that it needs, and starts a shorter one after a skip', async () => {
    const user = userEvent.setup();
    const [makeBed, stretch, vitamins] = [
      toRunnableTask(1, 'Make bed'),
      toRunnableTask(2, 'Stretch'),
      toRunnableTask(3, 'Vitamins'),
    ];
    const short = { ...vitamins, steps: vitamins.steps.map(s => ({ ...s, estimateSeconds: 60 })) };
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:09');
    await openMorning('/tasks', [makeBed, stretch, short], event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));
    await passSeconds(300);

    expect(screen.getByRole('heading', { name: 'Stretch' })).toBeOnTheScreen();
    expect(screen.getByText('Does not fit: it needs 5 min')).toBeOnTheScreen();
    expect(screen.getByText('Morning ends in 3 min')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Next Stretch' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Skip the step' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Vitamins' })).toBeOnTheScreen();
  });

  it('names the step that does not fit in the run bar', async () => {
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:09');
    const tasks = [toRunnableTask(1, 'Make bed'), toRunnableTask(2, 'Stretch')];
    await openMorning('/tasks', tasks, event);

    await passSeconds(360);

    const name = 'Open the run of Morning, Does not fit: Stretch, Morning ends in 3 min';
    expect(screen.getByRole('link', { name })).toHaveTextContent(/3 min$/);
  });

  it('says that "Morning" is overbooked by 15 minutes, until you close the message', async () => {
    const user = userEvent.setup();
    const tasks = [1, 2, 3, 4].map(number => toRunnableTask(number, `Task ${number}`));
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T12:05');
    await openMorning('/tasks', tasks, event);
    await passSeconds(60);
    const message = screen.queryByText('Morning is overbooked by 15 minutes.');

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(message).not.toBeNull();
    expect(screen.queryByText(/is overbooked/)).toBeNull();
  });

  it('names an event that matches no block, and does not name it again in a new start', async () => {
    const sendAppState = watchAppState();
    const events = [timed('Mornings', '2026-12-28T12:00', '2026-12-28T13:00')];
    const day = await openBlockDay('/tasks', { tasks: [], blocks: [], events });
    await passSeconds(60);
    const message = screen.queryByText('Mornings matches no block.');

    await sendAppState('background');
    await screen.unmount();
    await openBlockApp('/tasks', day);

    expect(message).not.toBeNull();
    expect(screen.queryByText(/matches no block/)).toBeNull();
  });

  it('goes on with the block after the app was closed, with its end unchanged', async () => {
    const sendAppState = watchAppState();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T13:00');
    const tasks = [toRunnableTask(1, 'Make bed'), toRunnableTask(2, 'Shower')];
    const day = await openMorning('/tasks', tasks, event);
    await passSeconds(120);
    await sendAppState('background');
    await screen.unmount();
    await passSeconds(600);

    await openBlockApp(`/blocks/${morningBlockId}/run`, day);

    expect(getCurrentStep().getByRole('heading', { name: 'Make bed' })).toBeOnTheScreen();
    expect(screen.getByText('ends 08:00')).toBeOnTheScreen();
  });

  it('says that nothing runs on the run page of a block without an event', async () => {
    const event = timed('Morning', '2026-12-28T15:00', '2026-12-28T16:00');

    await openMorning(`/blocks/${morningBlockId}/run`, [toRunnableTask(1, 'Make bed')], event);

    expect(screen.getByText('Nothing is running')).toBeOnTheScreen();
    expect(screen.getByText('A block starts with its event in your calendar.')).toBeOnTheScreen();
  });

  it('ends the block when its last step is done', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T13:00');
    await openMorning('/tasks', [toRunnableTask(1, 'Make bed')], event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));

    await finishSteps(user, 1);
    await passSeconds(1);

    expect(screen.getByText('Morning ended')).toBeOnTheScreen();
  });

  it('says that the step was not saved when its task was deleted before the block ended', async () => {
    const user = userEvent.setup();
    const event = timed('Morning', '2026-12-28T12:00', '2026-12-28T13:00');
    const day = await openMorning('/tasks', [toRunnableTask(1, 'Make bed')], event);
    await passSeconds(60);
    await user.press(screen.getByRole('link', { name: /^Open the run of Morning/ }));

    day.server.refuse('interruptStep', 'notFound');
    await noticeCalendarChange(day, []);
    await passSeconds(2);

    expect(screen.getByText('Morning ended')).toBeOnTheScreen();
    expect(
      screen.getByText('“Make bed” was not saved, because it or its task was deleted.')
    ).toBeOnTheScreen();
  });
});
