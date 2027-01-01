import { act, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';

import { openBlockPages, toBlock } from '../../_fixtures/block/block-pages';
import { getArea, pressArea } from '../../_fixtures/press-area';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the last page of Home, Plan, Progress, and Music', () => {
  it('shows the step again after Music, and then the arrow shows its task', async () => {
    const { clients } = createRoutineClients([], [toTask('a', 'Workout', [5])]);
    await openTasks(clients);
    const user = userEvent.setup();
    await user.press(await screen.findByRole('link', { name: 'Workout' }));
    await user.press(await screen.findByRole('button', { name: 'Settings of Step 1' }));
    expect(screen).toHavePathname('/tasks/a/steps/a-step-0');

    await pressArea('Music');
    expect(screen).toHavePathname('/library');

    await pressArea('Plan');
    expect(screen).toHavePathname('/tasks/a/steps/a-step-0');
    expect(getArea('Plan')).toBeSelected();

    await act(() => router.back());
    expect(screen).toHavePathname('/tasks/a');
  });

  it('shows the list that you came from when you press Plan in Plan', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const { clients } = createRoutineClients([toRoutine('r', 'Morning', [shower])], [shower]);
    await openTasks(clients, '/routines');
    await userEvent.setup().press(await screen.findByRole('link', { name: /^Morning/ }));
    await act(() => router.push('/tasks/shower'));

    await pressArea('Plan');

    expect(screen).toHavePathname('/routines');
  });

  it('remembers Sounds in Music', async () => {
    const { clients } = createRoutineClients([], []);
    await openTasks(clients);
    await pressArea('Music');
    await userEvent.setup().press(await screen.findByRole('tab', { name: 'Sounds' }));

    await pressArea('Plan');
    expect(screen).toHavePathname('/tasks');

    await pressArea('Music');
    expect(screen).toHavePathname('/sounds');
  });

  it('shows the last page of Plan from Settings, and never Settings again', async () => {
    const { clients } = createRoutineClients([], [toTask('a', 'Workout', [5])]);
    await openTasks(clients);
    await userEvent.setup().press(await screen.findByRole('link', { name: 'Workout' }));
    await pressArea('Music');
    await act(() => router.navigate('/settings'));
    expect(getArea('Music')).not.toBeSelected();

    await pressArea('Plan');
    expect(screen).toHavePathname('/tasks/a');

    await act(() => router.navigate('/settings'));
    await pressArea('Music');
    await pressArea('Plan');
    expect(screen).toHavePathname('/tasks/a');
  });

  it('keeps Home lit on a block that you opened from Home, and shows that block again', async () => {
    await openBlockPages('/', { blocks: [toBlock('Chores', { id: 'chores' })] });
    await act(() => router.push('/blocks/chores'));
    expect(getArea('Home')).toBeSelected();

    await pressArea('Music');
    await pressArea('Home');
    expect(screen).toHavePathname('/blocks/chores');
    expect(getArea('Home')).toBeSelected();

    await pressArea('Home');
    expect(screen).toHavePathname('/');
  });

  it('shows a task that you add and open in Music in Plan, and keeps Sounds in Music', async () => {
    const { clients } = createRoutineClients([], []);
    await openTasks(clients, '/sounds');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Task title'), 'Buy guitar strings');
    await user.press(screen.getByRole('button', { name: 'Add and open' }));
    expect(await screen.findByDisplayValue('Buy guitar strings')).toBeOnTheScreen();
    expect(getArea('Plan')).toBeSelected();

    await pressArea('Music');
    expect(screen).toHavePathname('/sounds');

    await pressArea('Plan');
    expect(await screen.findByDisplayValue('Buy guitar strings')).toBeOnTheScreen();

    await pressArea('Plan');
    expect(screen).toHavePathname('/tasks');
  });

  it('shows the whole day again when you press Plan and then Home', async () => {
    await openBlockPages('/');
    await act(() => router.push('/day'));

    await pressArea('Plan');
    expect(screen).toHavePathname('/tasks');

    await pressArea('Home');
    expect(screen).toHavePathname('/day');
  });
});
