import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { RoutineApiFake } from '../../_fakes/routine/routine-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openRoutines } from '../../_fixtures/routine/routine-routes';

describe('leaving the routine editor', () => {
  it('asks before leaving with unsaved changes and keeps them after Keep editing', async () => {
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

    await user.type(name, ' at home');
    await user.press(screen.getByRole('button', { name: 'Back to routines' }));

    expect(await screen.findByText('Save your changes?')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Keep editing' }));

    expect(screen.getByLabelText('Name')).toHaveDisplayValue('Morning routine at home');

    await user.press(screen.getByRole('button', { name: 'Back to routines' }));
    await user.press(await screen.findByRole('button', { name: 'Discard changes' }));

    expect(await screen.findByRole('link', { name: 'Morning routine' })).toBeOnTheScreen();
    expect(routineApi.savedRequests).toEqual([]);
  });

  it('returns to the routine list at once when nothing changed', async () => {
    const routine = {
      id: 'morning',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Morning routine',
      entries: [],
    };
    const routineApi = new RoutineApiFake([routine]);
    await openRoutines(createAppClientsFake({ routineApi }), '/routines/morning');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Morning routine');

    await user.press(screen.getByRole('button', { name: 'Back to routines' }));

    expect(await screen.findByRole('link', { name: 'Morning routine' })).toBeOnTheScreen();
    expect(screen.queryByText('Save your changes?')).toBeNull();
  });
});
