import { act, screen, userEvent } from '@testing-library/react-native';

import { PendingRoutineSaveApiFake } from '../../_fakes/routine/pending-routine-save-api.fake';
import { RefusingRoutineSaveApiFake } from '../../_fakes/routine/refusing-routine-save-api.fake';
import { UnconfirmedRoutineSaveApiFake } from '../../_fakes/routine/unconfirmed-routine-save-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { goBackFromAddWindow } from '../../_fixtures/task/add-window';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('adding a routine from the add window', () => {
  it.each(['/tasks', '/history', '/library'])(
    'opens with Task chosen, and offers Task, Routine, and Block, on %s',
    async path => {
      await openTasks(createAppClientsFake(), path);
      const user = userEvent.setup();

      await user.press(await screen.findByRole('button', { name: 'Add' }));

      expect(screen.getByRole('tab', { name: 'Task' })).toBeSelected();
      expect(screen.getByRole('tab', { name: 'Routine' })).not.toBeSelected();
      expect(screen.getByRole('tab', { name: 'Block' })).not.toBeSelected();
      expect(screen.getByLabelText('Task title')).toBeOnTheScreen();
    }
  );

  it.each([
    { path: '/', kind: 'Block', field: 'Block name' },
    { path: '/routines', kind: 'Routine', field: 'Routine name' },
    { path: '/blocks', kind: 'Block', field: 'Block name' },
  ])(
    'opens with $kind chosen on $path, also after another choice',
    async ({ path, kind, field }) => {
      await openTasks(createAppClientsFake(), path);
      const user = userEvent.setup();

      await user.press(await screen.findByRole('button', { name: 'Add' }));
      expect(screen.getByRole('tab', { name: kind })).toBeSelected();
      expect(screen.getByLabelText(field)).toBeOnTheScreen();
      await user.press(screen.getByRole('tab', { name: 'Task' }));
      await user.press(screen.getByRole('button', { name: 'Close' }));
      await user.press(screen.getByRole('button', { name: 'Add' }));

      expect(screen.getByRole('tab', { name: kind })).toBeSelected();
    }
  );

  it('adds three routines with Enter in a window that stays open, and shows them in the open list', async () => {
    await openTasks(createAppClientsFake(), '/routines');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Routine' }));
    const field = screen.getByLabelText('Routine name');

    await user.type(field, '  Morning routine ', { submitEditing: true });
    expect(await screen.findByText('Added "Morning routine".')).toBeOnTheScreen();
    expect(field).toHaveDisplayValue('');
    await user.type(field, 'Gym', { submitEditing: true });
    expect(await screen.findByText('Added "Gym".')).toBeOnTheScreen();
    await user.type(field, 'Bedtime', { submitEditing: true });

    expect(await screen.findByText('Added "Bedtime".')).toBeOnTheScreen();
    expect(field).toHaveDisplayValue('');
    expect(await screen.findByRole('link', { name: 'Morning routine' })).toBeOnTheScreen();
    expect(await screen.findByRole('link', { name: 'Gym' })).toBeOnTheScreen();
    expect(await screen.findByRole('link', { name: 'Bedtime' })).toBeOnTheScreen();
  });

  it('adds two routines with the Add button, and closes with the X', async () => {
    await openTasks(createAppClientsFake(), '/routines');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Routine' }));
    const field = screen.getByLabelText('Routine name');
    await user.type(field, 'Morning routine');
    await user.press(screen.getByRole('button', { name: 'Add routine' }));
    expect(await screen.findByText('Added "Morning routine".')).toBeOnTheScreen();
    expect(field).toHaveDisplayValue('');
    await user.type(field, 'Gym');
    await user.press(screen.getByRole('button', { name: 'Add routine' }));
    expect(await screen.findByText('Added "Gym".')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByLabelText('Routine name')).toBeNull();
    expect(await screen.findByRole('link', { name: 'Morning routine' })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Gym' })).toBeOnTheScreen();
  });

  it('adds a routine with the pencil and opens its editor', async () => {
    await openTasks(createAppClientsFake(), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Routine' }));
    expect(screen.queryByRole('button', { name: /^(Status|Date|Repeat|Priority)/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Add routine' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add and open' })).toBeDisabled();
    await user.type(screen.getByLabelText('Routine name'), 'Morning routine');
    await user.press(screen.getByRole('button', { name: 'Add and open' }));

    expect(await screen.findByDisplayValue('Morning routine')).toBeOnTheScreen();
    expect(screen.getByText('Nothing in this routine yet.')).toBeOnTheScreen();
  });

  it('keeps the task title and the routine name apart, also after the window closes', async () => {
    await openTasks(createAppClientsFake(), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Task title'), 'Pay rent');
    await user.press(screen.getByRole('tab', { name: 'Routine' }));
    expect(screen.getByLabelText('Routine name')).toHaveDisplayValue('');
    await user.type(screen.getByLabelText('Routine name'), 'Morning');
    await user.press(screen.getByRole('tab', { name: 'Task' }));
    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('Pay rent');
    await goBackFromAddWindow();
    await user.press(screen.getByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Routine' }));

    expect(screen.getByLabelText('Routine name')).toHaveDisplayValue('Morning');
  });

  it.each([
    {
      name: 'refused',
      routineApi: new RefusingRoutineSaveApiFake(),
      message: 'The server rejected this name. Edit it and try again.',
    },
    {
      name: 'unconfirmed',
      routineApi: new UnconfirmedRoutineSaveApiFake(),
      message: 'The routine was not added. Try again.',
    },
  ])('stays open with the name and a message after a $name save', async fake => {
    await openTasks(createAppClientsFake({ routineApi: fake.routineApi }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Routine' }));
    await user.type(screen.getByLabelText('Routine name'), 'Morning routine', {
      submitEditing: true,
    });

    expect(await screen.findByText(fake.message)).toBeOnTheScreen();
    expect(screen.getByLabelText('Routine name')).toHaveDisplayValue('Morning routine');
    expect(screen.queryByText(/^Added /)).toBeNull();
  });

  it('shows "Enter a name." for a name of only spaces, and drops the name when the X closes the window', async () => {
    await openTasks(createAppClientsFake(), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Routine' }));
    await user.type(screen.getByLabelText('Routine name'), '   ', { submitEditing: true });
    expect(await screen.findByText('Enter a name.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Close' }));
    await user.press(screen.getByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Routine' }));

    expect(screen.queryByText('Enter a name.')).toBeNull();
    expect(screen.getByLabelText('Routine name')).toHaveDisplayValue('');
  });

  it('turns off the choice while a routine is being added, and keeps the name typed in that time', async () => {
    const routineApi = new PendingRoutineSaveApiFake();
    await openTasks(createAppClientsFake({ routineApi }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Routine' }));
    await user.type(screen.getByLabelText('Routine name'), 'Evening routine', {
      submitEditing: true,
    });

    expect(await screen.findByText('Adding routine…')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Task' })).toBeDisabled();
    await user.type(screen.getByLabelText('Routine name'), 'Gym', { submitEditing: true });
    await act(() => routineApi.finishSave());

    expect(await screen.findByText('Added "Evening routine".')).toBeOnTheScreen();
    expect(screen.getByLabelText('Routine name')).toHaveDisplayValue('Gym');
    expect(routineApi.savedRoutines.map(routine => routine.name)).toEqual(['Evening routine']);
  });
});
