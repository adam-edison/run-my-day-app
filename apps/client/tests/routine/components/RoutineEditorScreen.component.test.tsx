import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { FailingRoutineSaveApiFake } from '../../_fakes/routine/failing-routine-save-api.fake';
import { RoutineApiFake } from '../../_fakes/routine/routine-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openRoutines } from '../../_fixtures/routine/routine-routes';

describe('routine editor screen', () => {
  it('adds two tasks, moves the second to the top, shows the estimate, and saves the order', async () => {
    const shower = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Shower',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [
        {
          id: '1a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c8d',
          title: 'Shower',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const vitamins = {
      id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Vitamins',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [
        {
          id: '2b3c4d5e-6f7a-4b2c-9d3e-4f5a6b7c8d9e',
          title: 'Vitamins',
          estimateSeconds: 60,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const routine = {
      id: 'morning',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning routine',
      entries: [],
    };
    const routineApi = new RoutineApiFake([routine], [shower, vitamins]);
    const taskApi = new TaskApiFake([shower, vitamins]);
    await openRoutines(createAppClientsFake({ routineApi, taskApi }), '/routines/morning');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Morning routine');

    expect(screen.getByText('No entries in this routine yet.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Add a task' }));
    await user.press(screen.getByRole('button', { name: 'Shower' }));
    await user.press(screen.getByRole('button', { name: 'Add a task' }));
    await user.press(screen.getByRole('button', { name: 'Vitamins' }));

    expect(screen.getByText('2 tasks · 11 min')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Move Vitamins up' }));

    const titles = screen.getAllByText(/^(Shower|Vitamins)$/).map(title => title.props.children);
    expect(titles).toEqual(['Vitamins', 'Shower']);
    expect(screen.getByRole('button', { name: 'Move Vitamins up' })).toBeDisabled();
    expect(screen.getByText('Unsaved changes')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('link', { name: 'Morning routine' })).toBeOnTheScreen();
    expect(routineApi.savedRequests).toEqual([
      {
        id: 'morning',
        name: 'Morning routine',
        entries: [
          { loopCount: 1, taskId: vitamins.id },
          { loopCount: 1, taskId: shower.id },
        ],
      },
    ]);
    expect(screen.getByText('2 tasks · 11 min')).toBeOnTheScreen();
  });

  it('removes an entry and saves the routine without it', async () => {
    const shower = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Shower',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [
        {
          id: '1a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c8d',
          title: 'Shower',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const routine = {
      id: 'morning',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning routine',
      entries: [{ id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', loopCount: 1, task: shower }],
    };
    const routineApi = new RoutineApiFake([routine], [shower]);
    await openRoutines(createAppClientsFake({ routineApi }), '/routines/morning');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Morning routine');

    expect(screen.getByText('1 task · 10 min')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Remove Shower' }));

    expect(screen.getByText('0 tasks · 0 min')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(routineApi.savedRequests).toEqual([
      { id: 'morning', name: 'Morning routine', entries: [] },
    ]);
  });

  it('shows a name error and keeps a blank name without saving it', async () => {
    const routine = {
      id: 'morning',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning routine',
      entries: [],
    };
    const routineApi = new RoutineApiFake([routine]);
    await openRoutines(createAppClientsFake({ routineApi }), '/routines/morning');
    const user = userEvent.setup();
    const name = await screen.findByDisplayValue('Morning routine');

    await user.clear(name);
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Enter a name.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Name')).toHaveDisplayValue('');
    expect(routineApi.savedRequests).toEqual([]);
  });

  it('keeps the typed name and the entries when the server does not confirm the save', async () => {
    const shower = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Shower',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [
        {
          id: '1a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c8d',
          title: 'Shower',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const routine = {
      id: 'morning',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning routine',
      entries: [{ id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', loopCount: 1, task: shower }],
    };
    const routineApi = new FailingRoutineSaveApiFake([routine], new Error('Request failed'));
    await openRoutines(createAppClientsFake({ routineApi }), '/routines/morning');
    const user = userEvent.setup();
    const name = await screen.findByDisplayValue('Morning routine');

    await user.type(name, ' at home');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText(
        'The server did not confirm your changes. Save again to make sure they are kept.'
      )
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Name')).toHaveDisplayValue('Morning routine at home');
    expect(screen.getByText('Shower')).toBeOnTheScreen();
  });

  it('shows the deleted-task message when the server refuses the save', async () => {
    const routine = {
      id: 'morning',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning routine',
      entries: [],
    };
    const routineApi = new FailingRoutineSaveApiFake([routine], 'entryMissing');
    await openRoutines(createAppClientsFake({ routineApi }), '/routines/morning');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Morning routine');

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText('A task in this routine was deleted. Remove it and save again.')
    ).toBeOnTheScreen();
  });

  it('says the routine could not be found', async () => {
    await openRoutines(createAppClientsFake(), '/routines/missing');

    expect(await screen.findByText('This routine could not be found.')).toBeOnTheScreen();
  });
});
