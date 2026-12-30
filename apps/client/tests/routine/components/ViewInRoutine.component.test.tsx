import { act, screen, userEvent, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';

import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { openOutline, toLineNames } from '../../_fixtures/outline/outline-screen';
import {
  createRoutineClients,
  openAddPicker,
  readEntryNames,
  removeEntry,
  toRoutine,
  toSavedEntryIds,
  toTask,
} from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';
import { toSavedView } from '../../_fixtures/task-view/saved-view';
import { chooseView } from '../../_fixtures/task-view/view-tools';

describe('a task view in a routine', () => {
  it('finds the view "Housework" by its name in the picker, and adds it with the length of its tasks', async () => {
    const dust = toTask('dust', 'Dust', [10]);
    const vacuum = toTask('vacuum', 'Vacuum', [15]);
    const shower = toTask('shower', 'Shower', [5]);
    const housework = { ...toSavedView('housework', 'Housework'), tasks: [dust, vacuum] };
    const morning = toRoutine('morning', 'Morning routine', [shower]);
    const tasks = [dust, vacuum, shower];
    const { clients, routineApi } = createRoutineClients([morning], tasks, { views: [housework] });
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.type(await openAddPicker(user), 'house');
    const group = within(screen.getByLabelText('Task views'));
    expect(group.getByText('Task view, 2 tasks, 25 min')).toBeOnTheScreen();
    await user.press(group.getByRole('option', { name: 'Add Housework' }));

    await waitFor(() => expect(toSavedEntryIds(routineApi)).toEqual(['shower', 'housework']));
    expect(readEntryNames()).toEqual(['Shower', 'Housework']);
    expect(screen.getByRole('link', { name: 'Housework, Task view, 25 min' })).toBeOnTheScreen();
  });

  it('has no group of views, and no All tasks, in the picker of an account without views', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients } = createRoutineClients([morning], [shower]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await openAddPicker(user);

    const matches = within(screen.getByLabelText('Matching tasks, routines, and views'));
    const names = matches.getAllByRole('option').map(option => option.props.accessibilityLabel);
    expect(names).toEqual(['Add Shower', 'Add Morning routine']);
    expect(matches.queryByText('Task views')).toBeNull();
  });

  it('gives a view with a limit of 1 task the length of its first task', async () => {
    const dust = toTask('dust', 'Dust', [10]);
    const vacuum = toTask('vacuum', 'Vacuum', [15]);
    const limit = { unit: 'tasks' as const, count: 1 };
    const housework = {
      ...toSavedView('housework', 'Housework', { limit }),
      tasks: [dust, vacuum],
    };
    const morning = toRoutine('morning', 'Morning routine', [housework]);
    const { clients } = createRoutineClients([morning], [dust, vacuum], { views: [housework] });

    await openTasks(clients, '/routines/morning');

    expect(
      await screen.findByRole('link', { name: 'Housework, Task view, 10 min' })
    ).toBeOnTheScreen();
  });

  it('says "1 step won\'t fit" at a view with a limit of 10 minutes, because Vacuum takes 15', async () => {
    const dust = toTask('dust', 'Dust', [10]);
    const vacuum = toTask('vacuum', 'Vacuum', [15]);
    const limit = { unit: 'minutes' as const, count: 10 };
    const housework = {
      ...toSavedView('housework', 'Housework', { limit }),
      tasks: [vacuum, dust],
    };
    const morning = toRoutine('morning', 'Morning routine', [housework]);
    const { clients } = createRoutineClients([morning], [dust, vacuum], { views: [housework] });

    await openTasks(clients, '/routines/morning');

    const name = "Housework, Task view, 1 step won't fit, 10 min";
    expect(await screen.findByRole('link', { name })).toBeOnTheScreen();
    expect(screen.getByText("1 step won't fit")).toBeOnTheScreen();
  });

  it('removes a view from the routine and brings it back with Undo', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const housework = { ...toSavedView('housework', 'Housework'), tasks: [] };
    const morning = toRoutine('morning', 'Morning routine', [shower, housework]);
    const { clients, routineApi } = createRoutineClients([morning], [shower], {
      views: [housework],
    });
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();
    await screen.findByRole('link', { name: 'Housework, Task view, 0 min' });

    await removeEntry(user, 'Housework');
    await waitFor(() => expect(toSavedEntryIds(routineApi)).toEqual(['shower']));
    await user.press(screen.getByRole('button', { name: 'Undo' }));

    await waitFor(() => expect(toSavedEntryIds(routineApi)).toEqual(['shower', 'housework']));
    expect(readEntryNames()).toEqual(['Shower', 'Housework']);
  });

  it('opens the Tasks page with the view from its row', async () => {
    const dust = toTask('dust', 'Dust', [10]);
    const saved = toSavedView('housework', 'Housework');
    const housework = { ...saved, tasks: [dust] };
    const morning = toRoutine('morning', 'Morning routine', [housework]);
    const { taskApi, routineApi } = createRoutineClients([morning], [dust], {
      views: [housework],
    });
    const taskViewApi = new TaskViewApiFake([saved]);
    await openTasks(
      createAppClientsFake({ taskApi, routineApi, taskViewApi }),
      '/routines/morning'
    );
    const user = userEvent.setup();

    await user.press(await screen.findByRole('link', { name: 'Housework, Task view, 10 min' }));

    expect(
      await screen.findByRole('button', { name: 'View, Housework, 1 task' })
    ).toBeOnTheScreen();
    expect(screen).toHavePathname('/tasks');
  });

  it('opens the view again from its row after All tasks was chosen and the user went back', async () => {
    const dust = toTask('dust', 'Dust', [10]);
    const saved = toSavedView('housework', 'Housework');
    const housework = { ...saved, tasks: [dust] };
    const morning = toRoutine('morning', 'Morning routine', [housework]);
    const { taskApi, routineApi } = createRoutineClients([morning], [dust], {
      views: [housework],
    });
    const taskViewApi = new TaskViewApiFake([saved]);
    await openTasks(
      createAppClientsFake({ taskApi, routineApi, taskViewApi }),
      '/routines/morning'
    );
    const user = userEvent.setup();
    await user.press(await screen.findByRole('link', { name: 'Housework, Task view, 10 min' }));
    await screen.findByRole('button', { name: 'View, Housework, 1 task' });
    await chooseView(user, 'All tasks');
    await screen.findByRole('button', { name: 'View, All tasks, 1 task' });

    await act(() => router.back());
    expect(screen).toHavePathname('/routines/morning');
    await user.press(await screen.findByRole('link', { name: 'Housework, Task view, 10 min' }));

    expect(
      await screen.findByRole('button', { name: 'View, Housework, 1 task' })
    ).toBeOnTheScreen();
  });

  it('shows every task when the linked view was deleted', async () => {
    const dust = toTask('dust', 'Dust', [10]);
    const { taskApi } = createRoutineClients([], [dust]);
    const taskViewApi = new TaskViewApiFake([toSavedView('chores', 'Chores')]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }), '/tasks?view=housework');

    expect(
      await screen.findByRole('button', { name: 'View, All tasks, 1 task' })
    ).toBeOnTheScreen();
  });

  it('shows the tasks of the view below its line in the outline', async () => {
    const dust = toTask('dust', 'Dust', [10]);
    const housework = { ...toSavedView('housework', 'Housework'), tasks: [dust] };
    const morning = toRoutine('morning', 'Morning routine', [housework]);
    const { clients } = createRoutineClients([morning], [dust], { views: [housework] });
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    const dialog = await openOutline(user);
    await within(dialog).findByRole('button', { name: 'Housework, Task view' });

    expect(toLineNames(dialog)).toEqual([
      'Morning routine, Routine',
      'Housework, Task view',
      'Dust, Task',
      'Step 1, Step',
    ]);
  });

  it('shows a view in an archived routine without a way to add an entry or start a run', async () => {
    const housework = { ...toSavedView('housework', 'Housework'), tasks: [] };
    const routine = toRoutine('morning', 'Morning routine', [housework]);
    const morning = { ...routine, isArchived: true };
    const { clients } = createRoutineClients([morning], [], { views: [housework] });
    await openTasks(clients, '/routines/morning');

    expect(await screen.findByText('Archived, read-only')).toBeOnTheScreen();
    expect(readEntryNames()).toEqual(['Housework']);
    expect(screen.queryByRole('button', { name: 'Add a task, routine, or view' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
  });
});
