import { screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { FailingRoutineLoadApiFake } from '../../_fakes/routine/failing-routine-load-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import {
  createOutlineClients,
  openOutline,
  toCrumbNames,
  toHereLines,
  toLineNames,
  toMarkedStepTitles,
  toTabata,
} from '../../_fixtures/outline/outline-screen';
import { createRoutineClients, toRoutine } from '../../_fixtures/routine/routine-editor';
import { toTabataTask } from '../../_fixtures/task/tabata-task';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('outline', () => {
  it('lists Morning routine, Circuit, Tabata, its steps, and Stretch and marks Tabata as the place', async () => {
    await openTasks(createOutlineClients().clients, '/tasks/tabata?trail=morning,circuit');
    const user = userEvent.setup();

    const dialog = await openOutline(user);
    await within(dialog).findByRole('button', { name: 'Step 1, Step' });

    expect(toLineNames(dialog)).toEqual([
      'Morning routine, Routine',
      'Circuit, Routine',
      'Tabata, Task',
      'Work, Step, 3 loops',
      'Rest, Step',
      'Stretch, Task',
      'Step 1, Step',
    ]);
    const here = toHereLines(dialog);
    expect(here.map(line => line.props.accessibilityLabel)).toEqual(['Tabata, Task']);
  });

  it('shows the loop count of Work and the times of each line', async () => {
    await openTasks(createOutlineClients().clients, '/tasks/tabata?trail=morning,circuit');
    const user = userEvent.setup();

    const dialog = await openOutline(user);

    const work = await within(dialog).findByRole('button', { name: 'Work, Step, 3 loops' });
    expect(within(work).getByText('Step, 3 loops')).toBeOnTheScreen();
    expect(within(work).getByText('15 min')).toBeOnTheScreen();
    const tabata = within(dialog).getByRole('button', { name: 'Tabata, Task' });
    expect(within(tabata).getByText('20 min')).toBeOnTheScreen();
    const morning = within(dialog).getByRole('button', { name: 'Morning routine, Routine' });
    expect(within(morning).getByText('25 min')).toBeOnTheScreen();
  });

  it('opens the task editor at the pressed step and keeps the routines in the breadcrumbs', async () => {
    await openTasks(createOutlineClients().clients, '/tasks/stretch?trail=morning');
    const user = userEvent.setup();

    const dialog = await openOutline(user);
    await user.press(await within(dialog).findByRole('button', { name: 'Rest, Step' }));

    await waitFor(() => expect(screen.getByDisplayValue('Tabata')).toBeOnTheScreen());
    expect(screen.queryByRole('button', { name: 'Close outline' })).toBeNull();
    expect(await toMarkedStepTitles()).toEqual(['Rest']);
    expect(toCrumbNames()).toEqual(['Routines', 'Morning routine', 'Circuit']);
  });

  it('opens a routine editor from a routine line of the outline of a routine', async () => {
    await openTasks(createOutlineClients().clients, '/routines/morning');
    const user = userEvent.setup();

    const dialog = await openOutline(user);
    await within(dialog).findByRole('button', { name: 'Circuit, Routine' });
    const here = toHereLines(dialog);
    expect(here.map(line => line.props.accessibilityLabel)).toEqual(['Morning routine, Routine']);
    await user.press(within(dialog).getByRole('button', { name: 'Circuit, Routine' }));

    await waitFor(() => expect(screen.getByText('Circuit')).toBeOnTheScreen());
    expect(toCrumbNames()).toEqual(['Routines', 'Morning routine']);
  });

  it('opens the task editor of a task line pressed in the outline of a routine', async () => {
    await openTasks(createOutlineClients().clients, '/routines/morning');
    const user = userEvent.setup();

    const dialog = await openOutline(user);
    await user.press(await within(dialog).findByRole('button', { name: 'Stretch, Task' }));

    await waitFor(() => expect(screen.getByText('Stretch')).toBeOnTheScreen());
    expect(toCrumbNames()).toEqual(['Routines', 'Morning routine']);
  });

  it('closes the outline with its X and leaves the editor where it is', async () => {
    await openTasks(createOutlineClients().clients, '/tasks/stretch?trail=morning');
    const user = userEvent.setup();

    await openOutline(user);
    await user.press(screen.getByRole('button', { name: 'Close outline' }));

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Close outline' })).toBeNull());
    expect(screen.getByText('Stretch')).toBeOnTheScreen();
  });

  it('lists only the task and its steps for a task outside any routine', async () => {
    await openTasks(createOutlineClients().clients, '/tasks/tabata');
    const user = userEvent.setup();

    const dialog = await openOutline(user);
    await within(dialog).findByRole('button', { name: 'Rest, Step' });

    expect(toLineNames(dialog)).toEqual(['Tabata, Task', 'Work, Step, 3 loops', 'Rest, Step']);
    await user.press(within(dialog).getByRole('button', { name: 'Rest, Step' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Close outline' })).toBeNull());
    expect(await toMarkedStepTitles()).toEqual(['Rest']);
    expect(toCrumbNames()).toEqual(['Tasks']);
  });

  it('shows a message when the routine cannot be loaded and loads it after Try again', async () => {
    const tabata = toTabata();
    const morning = toRoutine('morning', 'Morning routine', [tabata]);
    const taskApi = new TaskApiFake([tabata]);
    const routineApi = new FailingRoutineLoadApiFake([morning], taskApi);
    await openTasks(createAppClientsFake({ taskApi, routineApi }), '/tasks/tabata?trail=morning');
    const user = userEvent.setup();

    await chooseInEditorMenu(user, 'Outline');
    expect(await screen.findByText('The outline could not be loaded.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('button', { name: 'Morning routine, Routine' })
    ).toBeOnTheScreen();
  });

  it('shows the group Round once, with its 8 loops and 8 min, in the outline of its task and of its routine', async () => {
    const tabata = toTabataTask(true);
    const morning = toRoutine('morning', 'Morning routine', [tabata]);
    const user = userEvent.setup();

    for (const address of ['/tasks/a', '/routines/morning']) {
      await openTasks(createRoutineClients([morning], [tabata]).clients, address);
      const dialog = await openOutline(user);
      const round = await within(dialog).findAllByRole('button', {
        name: 'Round, Step group, 8 loops',
      });

      expect(round.map(line => within(line).queryAllByText('8 min').length)).toEqual([1]);
      expect(within(dialog).getAllByRole('button', { name: 'Work, Step' })).toHaveLength(1);
      await screen.unmount();
    }
  });
});
