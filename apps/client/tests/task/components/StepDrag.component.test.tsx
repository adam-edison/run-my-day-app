import { act, screen } from '@testing-library/react-native';

import { FailingTaskSaveApiFake } from '../../_fakes/task/failing-task-save-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { dropRow, holdRow, letRowGo } from '../../_fixtures/task/drop-row';
import { openGroupedTask as openTask } from '../../_fixtures/task/grouped-task';
import { toPushUpTask } from '../../_fixtures/task/push-up-task';
import { readRowTitles } from '../../_fixtures/task/step-list';
import { toStepOutline } from '../../_fixtures/task/step-outline';
import { toTabataTask } from '../../_fixtures/task/tabata-task';

const setBreakId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('dropping a dragged step', () => {
  it('shows where "Rest" lands, drops it right below the open group "Set", undoes it, and redoes it', async () => {
    const task = toPushUpTask(true);
    const taskApi = new TaskApiFake([task]);
    const user = await openTask(taskApi);
    const rest = task.steps[2]!.id;
    await user.press(screen.getByRole('button', { name: 'Expand Set' }));
    await user.press(screen.getByRole('button', { name: 'Expand Rep' }));

    await holdRow(rest, { top: 169, distance: -46 });

    expect(screen.getByTestId('landing-line-level-2')).toBeOnTheScreen();

    await letRowGo(rest);

    const inRep = ['Set x 3: (Rep x 10: Down, Up, Rest)'];
    expect(toStepOutline(taskApi.tasks[0])).toEqual(inRep);
    expect(screen.queryByTestId(/^landing-line/)).toBeNull();

    await holdRow(rest, { top: 168, distance: 50 });

    expect(screen.getByTestId('landing-line-level-0')).toBeOnTheScreen();

    await letRowGo(rest);

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Set x 3: (Rep x 10: Down, Up)', 'Rest']);

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(toStepOutline(taskApi.tasks[0])).toEqual(inRep);

    await user.press(screen.getByRole('button', { name: 'Redo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Set x 3: (Rep x 10: Down, Up)', 'Rest']);
  });

  it('saves nothing when "Set break" goes back to its own place', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    const user = await openTask(taskApi);
    await user.press(screen.getByRole('button', { name: 'Expand Round' }));

    await dropRow(setBreakId, { top: 127, distance: -5 });
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(readRowTitles()).toEqual(['Round', 'Work', 'Rest', 'Set break']);
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('keeps "Set break" in the closed group "Round" and says that it is not saved when the server refuses it', async () => {
    const taskApi = new FailingTaskSaveApiFake(toTabataTask(true), 'repeatedStep');
    const user = await openTask(taskApi);

    await dropRow(setBreakId, { top: 42, distance: -50 });
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByText('Not saved.')).toBeOnTheScreen();
    expect(readRowTitles()).toEqual(['Round']);

    await user.press(screen.getByRole('button', { name: 'Expand Round' }));

    expect(readRowTitles()).toEqual(['Round', 'Work', 'Rest', 'Set break']);
  });
});
