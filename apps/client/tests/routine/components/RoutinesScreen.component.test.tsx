import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { RoutineApiFake } from '../../_fakes/routine/routine-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openRoutines } from '../../_fixtures/routine/routine-routes';

describe('routines screen', () => {
  it('shows an empty list when the user has no routines', async () => {
    await openRoutines(createAppClientsFake());

    expect(await screen.findByText('No routines yet.')).toBeOnTheScreen();
  });

  it('lists each routine with its task count and estimate', async () => {
    const shower = {
      id: 'shower',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Shower',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Shower',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const vitamins = {
      ...shower,
      id: 'vitamins',
      title: 'Vitamins',
      steps: [
        {
          id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
          title: 'Vitamins',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const routines = [
      {
        id: 'morning',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'Morning routine',
        entries: [
          { id: 'first', loopCount: 1, task: shower },
          { id: 'second', loopCount: 1, task: vitamins },
        ],
      },
      { id: 'evening', createdAt: '2026-12-10T10:00:00.000Z', name: 'Evening', entries: [] },
    ];
    const routineApi = new RoutineApiFake(routines);

    await openRoutines(createAppClientsFake({ routineApi }));

    expect(await screen.findByRole('link', { name: 'Morning routine' })).toBeOnTheScreen();
    expect(screen.getByText('2 tasks · 15 min')).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Evening' })).toBeOnTheScreen();
    expect(screen.getByText('0 tasks · 0 min')).toBeOnTheScreen();
  });

  it('clears the name and shows the saved routine after adding it', async () => {
    const routineApi = new RoutineApiFake();
    await openRoutines(createAppClientsFake({ routineApi }));
    const user = userEvent.setup();
    await screen.findByText('No routines yet.');

    const name = screen.getByLabelText('Routine name');
    await user.type(name, '  Morning routine  ', { submitEditing: true });

    expect(await screen.findByRole('link', { name: 'Morning routine' })).toBeOnTheScreen();
    expect(routineApi.routines.map(routine => routine.name)).toEqual(['Morning routine']);
    expect(name).toHaveDisplayValue('');
  });

  it('shows a message next to the name when it contains only spaces', async () => {
    const routineApi = new RoutineApiFake();
    await openRoutines(createAppClientsFake({ routineApi }));
    const user = userEvent.setup();
    await screen.findByText('No routines yet.');

    await user.type(screen.getByLabelText('Routine name'), '   ', { submitEditing: true });

    expect(await screen.findByText('Enter a name.')).toBeOnTheScreen();
    expect(routineApi.createSignals).toEqual([]);
  });
});
