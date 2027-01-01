import { act, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import { FlatList } from 'react-native';

import { openBlockPages, toBlock } from '../../_fixtures/block/block-pages';
import { readHighlightedRows } from '../../_fixtures/highlighted-rows';
import { giveListItsHeight } from '../../_fixtures/measured-list';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { openTimedRun, toRunTask } from '../../_fixtures/routine-run/timed-run';
import { createRoutineClients, toRoutine } from '../../_fixtures/routine/routine-editor';
import { addTask } from '../../_fixtures/task/added-task';
import { openAddWindow } from '../../_fixtures/task/add-window';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('leaving a page for the list with the new item', () => {
  it('highlights the new task when you answer the question of the routine page after 6 seconds', async () => {
    await withPhoneScreen(async () => {
      const { clients } = createRoutineClients([toRoutine('morning', 'Morning routine', [])], []);
      await openTasks(clients, '/routines/morning');
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await user.clear(await screen.findByDisplayValue('Morning routine'));

      await addTask(user, 'Pay rent');
      expect(await screen.findByText('Leave without your unsaved changes?')).toBeOnTheScreen();
      await act(() => jest.advanceTimersByTimeAsync(6000));
      await user.press(screen.getByRole('button', { name: 'Leave without them' }));

      expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
      expect(screen).toHavePathname('/tasks');
      expect(readHighlightedRows('Tasks')).toEqual(['Pay rent']);
    });
  });

  it('opens the Tasks page from the page of a run, and the routine keeps running', async () => {
    const stretch = toRunTask('Stretch', [{ title: 'Stretch', estimateSeconds: 600 }]);
    await openTimedRun([toRoutine('gym', 'Gym routine', [stretch])], [stretch]);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));
    await user.press(screen.getByRole('tab', { name: 'Progress' }));
    await user.type(await openAddWindow(user), 'Pay rent', { submitEditing: true });
    await screen.findByText('Added "Pay rent".');
    await act(() => router.push('/routines/gym/run'));

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/tasks');
    expect(readHighlightedRows('Tasks')).toEqual(['Pay rent']);
    expect(
      screen.getByRole('link', { name: /^Open the run of Gym routine, Stretch/ })
    ).toBeOnTheScreen();
  });

  it('scrolls to the new block as soon as the Blocks page knows the height of its list', async () => {
    const scrollToIndex = jest.spyOn(FlatList.prototype, 'scrollToIndex');
    await openBlockPages('/', { blocks: [toBlock('Morning'), toBlock('Afternoon')] });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Add a block' }));
    await user.type(screen.getByLabelText('Block name'), 'Evening', { submitEditing: true });
    await screen.findByText('Added "Evening".');
    await user.press(screen.getByRole('button', { name: 'Close' }));
    await screen.findByRole('link', { name: 'Evening' });
    expect(scrollToIndex).not.toHaveBeenCalled();

    await giveListItsHeight('Blocks');

    expect(scrollToIndex).toHaveBeenCalledWith({ index: 1, viewPosition: 0.5, animated: false });
    scrollToIndex.mockRestore();
  });
});
