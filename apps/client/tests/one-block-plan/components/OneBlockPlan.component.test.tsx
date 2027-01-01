import { screen, userEvent } from '@testing-library/react-native';

import { toBlock } from '../../_fixtures/block/block-pages';
import { timed } from '../../_fixtures/day-timeline/day-pages';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import {
  dishesId,
  morningId,
  morningPlan,
  openMorningPlan,
  readPlan,
  stretchId,
  toMorning,
} from '../../_fixtures/one-block-plan/one-block-plan';
import { readScheduleRows } from '../../_fixtures/plan-view/schedule-page';
import { toTask } from '../../_fixtures/routine/routine-editor';

describe('the plan of one block', () => {
  it('opens from the menu of the block on Week, with today first, and goes back to the block', async () => {
    const user = userEvent.setup();
    await openMorningPlan({}, `/blocks/${morningId}`);
    await screen.findByText('Events named "Morning"');

    await chooseInEditorMenu(user, 'Plan');

    expect(screen).toHavePathname(morningPlan);
    expect(
      await screen.findByRole('heading', { name: 'Dec 28 2026 to Jan 3 2027' })
    ).toBeOnTheScreen();
    expect(screen.getByText('Blocks › Morning')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Week' })).toBeChecked();
    expect(screen.queryByRole('radio', { name: 'Year' })).toBeNull();
    expect(readPlan()).toEqual([
      'Today, Dec 28, 7:00, over by 15 min',
      'Stretch routine, 20 min',
      'Call the bank, 25 min',
      'Dishes routine, does not fit',
      'Wed, Dec 30, 7:00',
      'Call the bank, 15 min',
      'Dishes routine, 15 min',
    ]);

    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(screen).toHavePathname(`/blocks/${morningId}`);
  });

  it('opens for an archived block, which is on no day', async () => {
    const user = userEvent.setup();
    const archived = toBlock('Morning', { id: morningId, isArchived: true });
    await openMorningPlan({ blocks: [archived] }, `/blocks/${morningId}`);
    await screen.findByText('Archived, read-only');

    await chooseInEditorMenu(user, 'Plan');

    expect(await screen.findByText('Not on these days')).toBeOnTheScreen();
  });

  it('shows Month with today chosen, and the work of the day that you press', async () => {
    const user = userEvent.setup();
    await openMorningPlan();

    await user.press(await screen.findByRole('radio', { name: 'Month' }));

    expect(screen.getByRole('heading', { name: 'Dec 28 2026 to Jan 31 2027' })).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Monday, Dec 28, 45 min, overbooked' })
    ).toHaveTextContent('2845 m');
    expect(readPlan()).toEqual([
      'Today, Dec 28, 7:00, over by 15 min',
      'Stretch routine, 20 min',
      'Call the bank, 25 min',
      'Dishes routine, does not fit',
    ]);

    await user.press(screen.getByRole('button', { name: 'Wednesday, Dec 30, 30 min' }));

    expect(readPlan()).toEqual([
      'Wed, Dec 30, 7:00',
      'Call the bank, 15 min',
      'Dishes routine, 15 min',
    ]);

    await user.press(screen.getByRole('button', { name: 'Tuesday, Dec 29, not on this day' }));

    expect(readPlan()).toEqual(['Tue, Dec 29, not on this day']);
  });

  it('shows a routine that does not fit, and not the tasks of a view that do not fit, and opens the routine', async () => {
    const user = userEvent.setup();
    const plumber = {
      ...toTask('plumber', 'Call the plumber', [5]),
      due: { date: '2026-12-28', time: null, isOptional: false },
    };
    const { tasks } = toMorning();
    await openMorningPlan({ tasks: [...tasks, plumber] });

    await screen.findByRole('link', { name: 'Dishes routine, does not fit' });
    expect(readPlan().slice(0, 4)).toEqual([
      'Today, Dec 28, 7:00, over by 15 min',
      'Stretch routine, 20 min',
      'Call the bank, 25 min',
      'Dishes routine, does not fit',
    ]);

    await user.press(screen.getByRole('radio', { name: 'Month' }));

    expect(readPlan()).toEqual([
      'Today, Dec 28, 7:00, over by 15 min',
      'Stretch routine, 20 min',
      'Call the bank, 25 min',
      'Dishes routine, does not fit',
    ]);

    await user.press(screen.getByRole('link', { name: 'Dishes routine, does not fit' }));

    expect(screen).toHavePathname(`/routines/${dishesId}`);
  });

  it('makes the time bold only on a day with too much work', async () => {
    const user = userEvent.setup();
    await openMorningPlan();

    await user.press(await screen.findByRole('radio', { name: 'Month' }));

    expect(screen.getByText('45 m')).toHaveStyle({ fontFamily: 'Outfit_600SemiBold' });
    expect(screen.getByText('30 m')).toHaveStyle({ fontFamily: 'Outfit_400Regular' });
  });

  it('stops at the last day that was read, in Week and in Month', async () => {
    const user = userEvent.setup();
    await openMorningPlan({ daysAhead: 8 });
    const readUntil = 'Your calendar has been read until Tuesday, Jan 5 at 6:00.';
    expect(await screen.findByRole('button', { name: 'Previous 7 days' })).toBeDisabled();
    expect(screen.queryByText(readUntil)).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Next 7 days' }));

    expect(screen.getByRole('heading', { name: 'Jan 4 2027 to Jan 10 2027' })).toBeOnTheScreen();
    expect(screen.getByText('Not on these days')).toBeOnTheScreen();
    expect(screen.getByText(readUntil)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Next 7 days' })).toBeDisabled();

    await user.press(screen.getByRole('radio', { name: 'Month' }));

    expect(screen.getByRole('heading', { name: 'Dec 28 2026 to Jan 31 2027' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Tuesday, Jan 5/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /^Wednesday, Jan 6/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next 5 weeks' })).toBeDisabled();
    expect(screen.getByText(readUntil)).toBeOnTheScreen();
  });

  it('shows both starts of a day, and adds up their time in Month', async () => {
    const user = userEvent.setup();
    const { events } = toMorning();
    const evening = timed('Morning', '2026-12-28T19:00', '2026-12-28T20:00');
    await openMorningPlan({ events: [...events, { ...evening, googleEventId: 'evening' }] });

    await screen.findByText('19:00');
    expect(readPlan()).toEqual([
      'Today, Dec 28, 7:00, over by 15 min',
      'Stretch routine, 20 min',
      'Call the bank, 25 min',
      'Dishes routine, does not fit',
      'Today, Dec 28, 19:00',
      'Call the bank, 15 min',
      'Dishes routine, 15 min',
      'Wed, Dec 30, 7:00, nothing to do',
    ]);

    await user.press(screen.getByRole('radio', { name: 'Month' }));

    expect(
      screen.getByRole('button', { name: 'Monday, Dec 28, 1 h, overbooked' })
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Wednesday, Dec 30, 0 min' })).toHaveTextContent(
      '300 m'
    );
  });

  it('opens a task and a routine, and goes back to the same day of the month', async () => {
    const user = userEvent.setup();
    await openMorningPlan();
    await user.press(await screen.findByRole('radio', { name: 'Month' }));
    await user.press(screen.getByRole('button', { name: 'Wednesday, Dec 30, 30 min' }));

    await user.press(screen.getByRole('link', { name: 'Call the bank, 15 min' }));

    expect(screen).toHavePathname('/tasks/bank');
    await user.press(await screen.findByRole('button', { name: 'Back to the plan' }));
    expect(screen).toHavePathname(morningPlan);
    expect(screen.getByLabelText('Wed, Dec 30, 7:00')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: /^Monday, Dec 28/ }));
    await user.press(screen.getByRole('link', { name: 'Stretch routine, 20 min' }));

    expect(screen).toHavePathname(`/routines/${stretchId}`);
    await user.press(await screen.findByRole('button', { name: 'Back to the plan' }));
    expect(screen.getByLabelText(/^Today, Dec 28/)).toBeOnTheScreen();
  });

  it('has the same "over by" time as the Schedule page', async () => {
    const user = userEvent.setup();
    await openMorningPlan({}, '/schedule');
    const morning = await screen.findByRole('link', { name: /Morning/ });
    expect(readScheduleRows('Monday, Dec 28')).toEqual([
      '7:00, Morning, over by 15 min',
      'Stretch routine, 20 min',
      'Call the bank, 10 min of 25 min',
    ]);

    await user.press(morning);
    await chooseInEditorMenu(user, 'Plan');

    expect(await screen.findByLabelText('Today, Dec 28, 7:00, over by 15 min')).toBeOnTheScreen();
  });
});
