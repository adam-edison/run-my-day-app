import { act, fireEvent, screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { openBlockPages, readBlockEntries, toBlock } from '../../_fixtures/block/block-pages';
import { timed } from '../../_fixtures/day-timeline/day-pages';
import { toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { toTaskView } from '../../_fixtures/task-view/task-view';

describe('page of a block', () => {
  it('shows its event name, next event, planned time, buffer, repeat, announcements, and list', async () => {
    const stretch = toTask('stretch', 'Stretch', [45]);
    const morningRoutine = toRoutine('morning-routine', 'Morning routine', [stretch]);
    const morning = toBlock('Morning', {
      entries: [
        { id: 'first', routineId: 'morning-routine' },
        { id: 'second', taskViewId: 'errands' },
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
    expect(screen.getByLabelText('Announces, 4 of 4 announcements')).toBeOnTheScreen();
    expect(screen.getByText('2 items')).toBeOnTheScreen();
    expect(readBlockEntries()).toEqual(['Morning routine, 45 min', 'Errands, 45 min']);
  });

  it('says that no event comes in the 14 days that the calendar was read ahead', async () => {
    const morning = toBlock('Morning');

    await openBlockPages(`/blocks/${morning.id}`, {
      blocks: [morning],
      calendarStatus: {
        state: 'connected',
        calendars: [{ id: 'blocks', name: 'Blocks' }],
        blocksCalendars: [{ id: 'blocks', name: 'Blocks', lastReadAt: '2026-12-28T05:00:00.000Z' }],
        daysAhead: 14,
      },
    });

    expect(await screen.findByLabelText('Next, No event in the next 14 days')).toBeOnTheScreen();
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

  it('adds a routine and a task view, and offers no All tasks', async () => {
    const routineId = '7c0e6f3a-1d5b-4c8e-9a42-5b1f0d3e6a77';
    const errandsId = '7c0e6f3a-1d5b-4c8e-9a42-5b1f0d3e6a78';
    const stretch = toTask('stretch', 'Stretch', [10]);
    const morning = toBlock('Morning');
    const { blockApi } = await openBlockPages(`/blocks/${morning.id}`, {
      blocks: [morning],
      routines: [toRoutine(routineId, 'Morning routine', [stretch])],
      tasks: [toTask('write', 'Write', [20])],
      taskViews: [toTaskView(errandsId, 'Errands')],
    });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add a routine or a view' }));
    await user.press(screen.getByRole('button', { name: 'Morning routine, 10 min' }));
    await user.press(screen.getByRole('button', { name: 'Add a routine or a view' }));
    expect(screen.queryByRole('button', { name: /^All tasks/ })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Errands, 1 task' }));

    expect(readBlockEntries()).toEqual(['Morning routine, 10 min', 'Errands, 20 min']);
    await waitFor(
      () =>
        expect(blockApi.savedBlocks[0]?.entries).toMatchObject([
          { routineId },
          { taskViewId: errandsId },
        ]),
      { timeout: 4000 }
    );
  });

  it('moves an item down with the action on its handle, and moves it back with Undo', async () => {
    const morning = toBlock('Morning', {
      entries: [
        { id: 'first', taskViewId: 'errands' },
        { id: 'second', taskViewId: 'reading' },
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
    expect(readBlockEntries()).toEqual(['Reading, 0 min', 'Errands, 0 min']);

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    expect(readBlockEntries()).toEqual(['Errands, 0 min', 'Reading, 0 min']);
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

  it('says that a block with an unknown address could not be found', async () => {
    await openBlockPages('/blocks/0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e', {
      blocks: [toBlock('Morning')],
    });

    expect(await screen.findByText('This block could not be found.')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Edit block')).toBeNull();
  });
});
