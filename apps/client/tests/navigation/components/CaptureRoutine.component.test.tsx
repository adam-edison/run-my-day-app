import { act, screen, userEvent, waitFor } from '@testing-library/react-native';

import { PendingRoutineSaveApiFake } from '../../_fakes/routine/pending-routine-save-api.fake';
import { RefusingRoutineSaveApiFake } from '../../_fakes/routine/refusing-routine-save-api.fake';
import { UnconfirmedRoutineSaveApiFake } from '../../_fakes/routine/unconfirmed-routine-save-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { goBackFromAddWindow } from '../../_fixtures/task/add-window';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('adding a routine from the add window', () => {
  it.each(['/tasks', '/routines', '/history', '/library'])(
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

  it('adds a routine with Enter, closes, and shows the routine in the open list', async () => {
    await openTasks(createAppClientsFake(), '/routines');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Routine' }));
    await user.type(screen.getByLabelText('Routine name'), '  Morning routine ', {
      submitEditing: true,
    });

    expect(await screen.findByRole('link', { name: 'Morning routine' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Routine name')).toBeNull();
  });

  it('adds a routine with the pencil and opens its editor', async () => {
    await openTasks(createAppClientsFake(), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Routine' }));
    expect(screen.queryByRole('button', { name: /^(Status|Date|Repeat|Priority)/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Add routine' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add and open the editor' })).toBeDisabled();
    await user.type(screen.getByLabelText('Routine name'), 'Morning routine');
    await user.press(screen.getByRole('button', { name: 'Add and open the editor' }));

    expect(await screen.findByDisplayValue('Morning routine')).toBeOnTheScreen();
    expect(screen.getByText('No tasks or routines yet.')).toBeOnTheScreen();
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
  });

  it('shows "Enter a name." for a name of only spaces, and removes it with Clear', async () => {
    await openTasks(createAppClientsFake(), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Routine' }));
    await user.type(screen.getByLabelText('Routine name'), '   ', { submitEditing: true });
    expect(await screen.findByText('Enter a name.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Clear' }));

    expect(screen.queryByText('Enter a name.')).toBeNull();
    expect(screen.getByLabelText('Routine name')).toHaveDisplayValue('');
  });

  it('turns off the choice and the field while a routine is being added, then closes', async () => {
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
    expect(screen.getByLabelText('Routine name')).toBeDisabled();
    await act(() => routineApi.finishSave());
    await waitFor(() => expect(screen.queryByLabelText('Routine name')).toBeNull());
  });
});
