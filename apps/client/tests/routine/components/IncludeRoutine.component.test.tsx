import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { FailingRoutineSaveApiFake } from '../../_fakes/routine/failing-routine-save-api.fake';
import { RoutineApiFake } from '../../_fakes/routine/routine-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openRoutines } from '../../_fixtures/routine/routine-routes';

describe('routine editor with an included routine', () => {
  it('offers only the other routine, includes it, adds its estimate, and saves its ID', async () => {
    const wipe = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Wipe counter',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [
        {
          id: '1a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c8d',
          title: 'Wipe counter',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const cleaning = {
      id: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Cleaning routine',
      entries: [{ id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', loopCount: 1, task: wipe }],
    };
    const morning = {
      id: 'morning',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning routine',
      entries: [],
    };
    const routineApi = new RoutineApiFake([cleaning, morning], [wipe]);
    await openRoutines(createAppClientsFake({ routineApi }), '/routines/morning');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Morning routine');

    await user.press(screen.getByRole('button', { name: 'Include a routine' }));

    expect(screen.queryByRole('button', { name: 'Morning routine' })).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Cleaning routine' }));

    expect(screen.getByText('Included routine · 1 task · 5 min')).toBeOnTheScreen();
    expect(screen.getByText('1 task · 5 min')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('link', { name: 'Morning routine' })).toBeOnTheScreen();
    expect(routineApi.savedRequests).toEqual([
      {
        id: 'morning',
        name: 'Morning routine',
        entries: [{ loopCount: 1, routineId: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071' }],
      },
    ]);
  });

  it('refuses to save Morning routine inside Cleaning routine while Cleaning is inside Morning', async () => {
    const cleaning = {
      id: 'cleaning',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Cleaning routine',
      entries: [],
    };
    const morning = {
      id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning routine',
      entries: [{ id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', loopCount: 1, routine: cleaning }],
    };
    const routineApi = new RoutineApiFake([morning, cleaning]);
    await openRoutines(createAppClientsFake({ routineApi }), '/routines/cleaning');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Cleaning routine');

    await user.press(screen.getByRole('button', { name: 'Include a routine' }));
    await user.press(screen.getByRole('button', { name: 'Morning routine' }));
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText(
        'Cleaning routine would contain itself: ' +
          'Cleaning routine → Morning routine → Cleaning routine.'
      )
    ).toBeOnTheScreen();
    expect(screen.getByText('Morning routine')).toBeOnTheScreen();
    expect(routineApi.savedRequests).toEqual([]);
  });

  it('shows the server’s message naming the routines when it refuses the save', async () => {
    const routine = {
      id: 'morning',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning routine',
      entries: [],
    };
    const message = 'Morning would contain itself: Morning → Cleaning → Morning.';
    const routineApi = new FailingRoutineSaveApiFake([routine], {
      type: 'containsItself',
      message,
    });
    await openRoutines(createAppClientsFake({ routineApi }), '/routines/morning');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Morning routine');

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText('Morning would contain itself: Morning → Cleaning → Morning.')
    ).toBeOnTheScreen();
  });
});
