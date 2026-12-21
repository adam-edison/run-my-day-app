import { act, screen, userEvent, within } from '@testing-library/react-native';

import { FailingRoutineListApiFake } from '../../_fakes/routine/failing-routine-list-api.fake';
import { PendingRoutineSaveApiFake } from '../../_fakes/routine/pending-routine-save-api.fake';
import { RefusingRoutineSaveApiFake } from '../../_fakes/routine/refusing-routine-save-api.fake';
import { RoutineApiFake } from '../../_fakes/routine/routine-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('routines screen', () => {
  it('shows an empty list and a count of 0 when the user has no routines', async () => {
    await openTasks(createAppClientsFake(), '/routines');

    expect(await screen.findByText('No routines yet.')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Routines 0' })).toBeSelected();
  });

  it('lists each routine with its task count, step count, and estimate', async () => {
    const routineApi = new RoutineApiFake([
      {
        id: 'morning',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'Morning routine',
        isArchived: false,
        entries: [
          {
            id: 'e1',
            task: {
              id: 'shower',
              createdAt: '2026-12-10T09:00:00.000Z',
              lastCompletedAt: null,
              completionCount: 0,
              title: 'Shower',
              status: 'ready',
              priority: 'none',
              notes: '',
              due: null,
              repeat: null,
              groups: [],
              steps: [
                {
                  id: 's1',
                  title: 'Wash',
                  estimateSeconds: 600,
                  loopCount: 1,
                  waitForDone: false,
                  groupId: null,
                  status: 'ready',
                  timeSpentSeconds: null,
                  finishedRounds: 0,
                  finishedLoops: 0,
                },
                {
                  id: 's2',
                  title: 'Dry',
                  estimateSeconds: 300,
                  loopCount: 1,
                  waitForDone: false,
                  groupId: null,
                  status: 'ready',
                  timeSpentSeconds: null,
                  finishedRounds: 0,
                  finishedLoops: 0,
                },
              ],
            },
          },
        ],
      },
      {
        id: 'evening',
        createdAt: '2026-12-10T11:00:00.000Z',
        name: 'Bedtime',
        isArchived: false,
        entries: [],
      },
    ]);

    await openTasks(createAppClientsFake({ routineApi }), '/routines');

    const list = await screen.findByLabelText('Routines');
    const texts = within(list)
      .getAllByText(/./)
      .map(text => text.props.children);
    expect(texts).toEqual([
      'Morning routine',
      '1 task · 2 steps · 15 min',
      'Bedtime',
      '0 tasks · 0 steps · 0 min',
    ]);
    expect(screen.getByRole('tab', { name: 'Routines 2' })).toBeSelected();
  });

  it('leaves the archived "Cleaning routine" out of the list and the count', async () => {
    const routineApi = new RoutineApiFake([
      {
        id: 'cleaning',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'Cleaning routine',
        isArchived: true,
        entries: [],
      },
      {
        id: 'evening',
        createdAt: '2026-12-10T11:00:00.000Z',
        name: 'Bedtime',
        isArchived: false,
        entries: [],
      },
    ]);

    await openTasks(createAppClientsFake({ routineApi }), '/routines');

    const list = await screen.findByLabelText('Routines');
    expect(within(list).getByText('Bedtime')).toBeOnTheScreen();
    expect(within(list).queryByText('Cleaning routine')).toBeNull();
    expect(screen.getByRole('tab', { name: 'Routines 1' })).toBeSelected();
  });

  it('adds a routine with the typed name and clears the field', async () => {
    const user = userEvent.setup();
    await openTasks(createAppClientsFake(), '/routines');
    await screen.findByText('No routines yet.');

    const field = screen.getByLabelText('Routine name');
    await user.type(field, '  Morning routine  ', { submitEditing: true });

    expect(await screen.findByText('Morning routine')).toBeOnTheScreen();
    expect(screen.getByText('0 tasks · 0 steps · 0 min')).toBeOnTheScreen();
    expect(field).toHaveDisplayValue('');
    expect(screen.getByRole('tab', { name: 'Routines 1' })).toBeSelected();
  });

  it('keeps Add routine disabled until the name has text, then adds the routine with it', async () => {
    const user = userEvent.setup();
    await openTasks(createAppClientsFake(), '/routines');
    await screen.findByText('No routines yet.');

    expect(screen.getByPlaceholderText('Type here to create a routine')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add routine' })).toBeDisabled();

    const field = screen.getByLabelText('Routine name');
    await user.type(field, 'Morning routine');
    expect(screen.getByRole('button', { name: 'Add routine' })).toBeEnabled();
    await user.press(screen.getByRole('button', { name: 'Add routine' }));

    expect(await screen.findByText('Morning routine')).toBeOnTheScreen();
    expect(field).toHaveDisplayValue('');
    expect(screen.getByRole('button', { name: 'Add routine' })).toBeDisabled();
  });

  it('empties the name and removes the name error when the user presses Clear', async () => {
    const user = userEvent.setup();
    await openTasks(createAppClientsFake(), '/routines');
    await screen.findByText('No routines yet.');
    const field = screen.getByLabelText('Routine name');

    await user.type(field, ' ', { submitEditing: true });
    expect(await screen.findByText('Enter a name.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Clear' }));

    expect(field).toHaveDisplayValue('');
    expect(screen.queryByText('Enter a name.')).toBeNull();
    expect(screen.getByText('No routines yet.')).toBeOnTheScreen();
  });

  it('shows "Enter a name." for a name of only spaces and adds nothing', async () => {
    const user = userEvent.setup();
    await openTasks(createAppClientsFake(), '/routines');
    await screen.findByText('No routines yet.');

    const field = screen.getByLabelText('Routine name');
    await user.type(field, '   ', { submitEditing: true });

    expect(await screen.findByText('Enter a name.')).toBeOnTheScreen();
    expect(screen.getByText('No routines yet.')).toBeOnTheScreen();
  });

  it('shows the server refusal and keeps the typed name', async () => {
    const user = userEvent.setup();
    const routineApi = new RefusingRoutineSaveApiFake();
    await openTasks(createAppClientsFake({ routineApi }), '/routines');
    await screen.findByText('No routines yet.');

    const field = screen.getByLabelText('Routine name');
    await user.type(field, 'Morning routine', { submitEditing: true });

    expect(
      await screen.findByText('The server rejected this name. Edit it and try again.')
    ).toBeOnTheScreen();
    expect(field).toHaveDisplayValue('Morning routine');
  });

  it('shows a load failure and lists the routines after Try again', async () => {
    const user = userEvent.setup();
    const routineApi = new FailingRoutineListApiFake();
    await openTasks(createAppClientsFake({ routineApi }), '/routines');

    expect(await screen.findByText('Your routines could not be loaded.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('No routines yet.')).toBeOnTheScreen();
  });

  it('shows Routines before Tasks in the Plan tabs', async () => {
    await openTasks(createAppClientsFake(), '/routines');

    await screen.findByText('No routines yet.');
    const tabs = screen.getByLabelText('Plan pages');
    const [routinesTab, tasksTab, ...otherTabs] = within(tabs).getAllByRole('tab');
    expect(routinesTab).toHaveAccessibleName('Routines 0');
    expect(tasksTab).toHaveAccessibleName('Tasks');
    expect(otherTabs).toEqual([]);
  });

  it('keeps the field open during a save, and keeps the name typed during it', async () => {
    const routineApi = new PendingRoutineSaveApiFake();
    await openTasks(createAppClientsFake({ routineApi }), '/routines');
    await screen.findByText('No routines yet.');
    const user = userEvent.setup();
    const field = screen.getByLabelText('Routine name');

    await user.type(field, 'Evening routine', { submitEditing: true, skipBlur: true });

    expect(await screen.findByText('Adding routine…')).toBeOnTheScreen();
    expect(field).toBeEnabled();

    await user.type(field, 'Weekend', { skipBlur: true });
    await act(() => routineApi.finishSave());

    expect(await screen.findByText('Evening routine')).toBeOnTheScreen();
    expect(field).toHaveDisplayValue('Weekend');
  });
});
