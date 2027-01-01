import { screen, userEvent, within } from '@testing-library/react-native';

import { FailingRoutineListApiFake } from '../../_fakes/routine/failing-routine-list-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('routines screen', () => {
  it('shows an empty list, whose button opens the add window with Routine chosen', async () => {
    await openTasks(createAppClientsFake(), '/routines');
    const user = userEvent.setup();

    expect(await screen.findByText('No routines yet.')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Routines' })).toBeSelected();
    await user.press(screen.getByRole('button', { name: 'Add a routine' }));

    expect(screen.getByRole('tab', { name: 'Routine' })).toBeSelected();
    expect(screen.getByLabelText('Routine name')).toBeOnTheScreen();
  });

  it('lists each routine with its length, and no length for a routine with no entries', async () => {
    const shower = toTask('shower', 'Shower', [10, 5]);
    const morning = toRoutine('morning', 'Morning routine', [shower]);
    const bedtime = toRoutine('bedtime', 'Bedtime', []);
    const { clients } = createRoutineClients([morning, bedtime], [shower]);

    await openTasks(clients, '/routines');

    const list = await screen.findByLabelText('Routines');
    expect(within(list).getByRole('link', { name: 'Morning routine, 15 min' })).toBeOnTheScreen();
    expect(within(list).getByRole('link', { name: 'Bedtime' })).toBeOnTheScreen();
    expect(within(list).queryByText(/task|step/)).toBeNull();
    expect(screen.getByLabelText('All routines, 2 routines')).toBeOnTheScreen();
  });

  it('leaves the archived "Cleaning routine" out of the list and the count', async () => {
    const cleaning = { ...toRoutine('cleaning', 'Cleaning routine', []), isArchived: true };
    const bedtime = toRoutine('bedtime', 'Bedtime', []);
    const { clients } = createRoutineClients([cleaning, bedtime], []);

    await openTasks(clients, '/routines');

    const list = await screen.findByLabelText('Routines');
    expect(within(list).getByText('Bedtime')).toBeOnTheScreen();
    expect(within(list).queryByText('Cleaning routine')).toBeNull();
    expect(screen.getByLabelText('All routines, 1 routine')).toBeOnTheScreen();
  });

  it('shows a load failure and the empty list after Try again', async () => {
    const user = userEvent.setup();
    const routineApi = new FailingRoutineListApiFake();
    await openTasks(createAppClientsFake({ routineApi }), '/routines');

    expect(await screen.findByText('Your routines could not be loaded.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('No routines yet.')).toBeOnTheScreen();
  });

  it('shows Schedule, Routines, Blocks, and Tasks in this order in the Plan tabs', async () => {
    await openTasks(createAppClientsFake(), '/routines');

    await screen.findByText('No routines yet.');
    const tabs = screen.getByLabelText('Plan pages');
    const [scheduleTab, routinesTab, blocksTab, tasksTab, ...otherTabs] =
      within(tabs).getAllByRole('tab');
    expect(scheduleTab).toHaveAccessibleName('Schedule');
    expect(routinesTab).toHaveAccessibleName('Routines');
    expect(blocksTab).toHaveAccessibleName('Blocks');
    expect(tasksTab).toHaveAccessibleName('Tasks');
    expect(otherTabs).toEqual([]);
  });
});
