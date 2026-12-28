import { act, fireEvent, screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { openBlockPages, readBlockEntries, toBlock } from '../../_fixtures/block/block-pages';
import { timed } from '../../_fixtures/day-timeline/day-pages';
import { toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { toTaskView } from '../../_fixtures/task-view/task-view';

describe('page of a block', () => {
  it('shows its event name, next event, planned time, buffer, repeat, and list', async () => {
    const stretch = toTask('stretch', 'Stretch', [45]);
    const morningRoutine = toRoutine('morning-routine', 'Morning routine', [stretch]);
    const morning = toBlock('Morning', {
      entries: [
        { id: 'first', routineId: 'morning-routine' },
        { id: 'second', taskViewId: 'errands', limit: { unit: 'tasks', count: 3 } },
      ],
    });

    await openBlockPages(`/blocks/${morning.id}`, {
      blocks: [morning],
      routines: [morningRoutine],
      tasks: [stretch],
      taskViews: [toTaskView('errands', 'Errands')],
      events: [timed('Morning', '2026-12-28T07:00', '2026-12-28T07:30')],
    });

    expect(await screen.findByText('Events named "Morning"')).toBeOnTheScreen();
    expect(screen.getByText('Plan › Blocks')).toBeOnTheScreen();
    expect(screen.getByLabelText('Next, today 7:00')).toBeOnTheScreen();
    expect(screen.getByLabelText('Planned, 45 min of 30 min, over by 15 min')).toBeOnTheScreen();
    expect(screen.getByLabelText('Buffer, 0 min')).toBeOnTheScreen();
    expect(screen.getByLabelText('Repeat, Plays its list once')).toBeOnTheScreen();
    expect(screen.getByText('2 items')).toBeOnTheScreen();
    expect(readBlockEntries()).toEqual(['Morning routine, 45 min', 'Errands, at most 3 tasks']);
  });

  it('refuses a buffer of 241 minutes, and saves a buffer of 10 minutes and the repeat', async () => {
    const morning = toBlock('Morning');
    const { blockApi } = await openBlockPages(`/blocks/${morning.id}`, { blocks: [morning] });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Buffer, 0 min' }));
    const field = screen.getByDisplayValue('0');
    await user.clear(field);
    await user.type(field, '241');
    await user.press(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Use a number from 0 to 240.')).toBeOnTheScreen();

    await user.clear(field);
    await user.type(field, '10');
    await user.press(screen.getByRole('button', { name: 'Save' }));
    await user.press(screen.getByRole('button', { name: 'Repeat, Plays its list once' }));
    await user.press(screen.getByRole('menuitem', { name: 'Repeats its list until it ends' }));

    expect(screen.getByRole('button', { name: 'Buffer, 10 min' })).toBeOnTheScreen();
    await waitFor(() =>
      expect(blockApi.savedBlocks[0]).toMatchObject({ bufferMinutes: 10, isRepeating: true })
    );
  });

  it('adds a routine and All tasks, refuses a limit of 0, and saves a limit of 5 steps', async () => {
    const routineId = '7c0e6f3a-1d5b-4c8e-9a42-5b1f0d3e6a77';
    const stretch = toTask('stretch', 'Stretch', [10]);
    const morning = toBlock('Morning');
    const { blockApi } = await openBlockPages(`/blocks/${morning.id}`, {
      blocks: [morning],
      routines: [toRoutine(routineId, 'Morning routine', [stretch])],
      tasks: [toTask('write', 'Write', [20])],
    });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add a routine or a view' }));
    await user.press(screen.getByRole('button', { name: 'Morning routine, 10 min' }));
    await user.press(screen.getByRole('button', { name: 'Add a routine or a view' }));
    await user.press(screen.getByRole('button', { name: 'All tasks, 1 task' }));
    await user.press(screen.getByRole('button', { name: 'All tasks, 20 min' }));
    await user.press(screen.getByRole('radio', { name: 'Steps' }));
    await user.clear(screen.getByLabelText('Limit'));
    await user.type(screen.getByLabelText('Limit'), '0');
    expect(screen.getByText('Use a whole number of at least 1.')).toBeOnTheScreen();

    await user.clear(screen.getByLabelText('Limit'));
    await user.type(screen.getByLabelText('Limit'), '5');
    expect(screen.queryByText('Use a whole number of at least 1.')).toBeNull();
    expect(screen.getByText('steps each time')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(readBlockEntries()).toEqual(['Morning routine, 10 min', 'All tasks, at most 5 steps']);
    await waitFor(
      () =>
        expect(blockApi.savedBlocks[0]?.entries).toMatchObject([
          { routineId },
          { taskViewId: null, limit: { unit: 'steps', count: 5 } },
        ]),
      { timeout: 4000 }
    );
  });

  it('moves an item down with the action on its handle, and moves it back with Undo', async () => {
    const morning = toBlock('Morning', {
      entries: [
        { id: 'first', taskViewId: 'errands', limit: { unit: 'tasks', count: 1 } },
        { id: 'second', taskViewId: 'reading', limit: { unit: 'minutes', count: 30 } },
      ],
    });
    await openBlockPages(`/blocks/${morning.id}`, {
      blocks: [morning],
      taskViews: [toTaskView('errands', 'Errands'), toTaskView('reading', 'Reading')],
    });
    const user = userEvent.setup();

    const handle = await screen.findByLabelText('Move Errands');
    await act(() =>
      fireEvent(handle, 'accessibilityAction', { nativeEvent: { actionName: 'moveDown' } })
    );
    expect(readBlockEntries()).toEqual(['Reading, at most 30 min', 'Errands, at most 1 task']);

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    expect(readBlockEntries()).toEqual(['Errands, at most 1 task', 'Reading, at most 30 min']);
  });

  it('removes a routine from the block, and brings it back with Undo', async () => {
    const stretch = toTask('stretch', 'Stretch', [10]);
    const morning = toBlock('Morning', {
      entries: [{ id: 'first', routineId: 'morning-routine' }],
    });
    await openBlockPages(`/blocks/${morning.id}`, {
      blocks: [morning],
      routines: [toRoutine('morning-routine', 'Morning routine', [stretch])],
    });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Morning routine, 10 min' }));
    expect(screen.getByRole('button', { name: 'Open the routine' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Remove from the block' }));
    expect(screen.getByText('Nothing in this block yet.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    expect(readBlockEntries()).toEqual(['Morning routine, 10 min']);
  });

  it('says that the name of another block is taken, and keeps the saved name', async () => {
    const morning = toBlock('Morning');
    const { blockApi } = await openBlockPages(`/blocks/${morning.id}`, {
      blocks: [morning, toBlock('Evening')],
    });
    const user = userEvent.setup();

    const form = within(await screen.findByLabelText('Edit block'));
    const name = form.getByDisplayValue('Morning');
    await user.clear(name);
    await user.type(name, 'evening');

    const message = 'You already have a block named Evening.';
    expect(await screen.findByText(message, {}, { timeout: 4000 })).toBeOnTheScreen();
    expect(blockApi.savedBlocks[0]?.name).toBe('Morning');
  });
});
