import { screen, userEvent, within } from '@testing-library/react-native';

import {
  getCurrentStep,
  getRunRows,
  openRunRows,
  openTimedRun,
  toRunTask,
} from '../../_fixtures/routine-run/timed-run';
import { openMorningRun } from '../../_fixtures/routine-run/run-screen';
import { toRoutine, toTask } from '../../_fixtures/routine/routine-editor';

afterEach(() => {
  jest.useRealTimers();
});

describe('skipping during a run', () => {
  it('goes to the next step, and sends nothing about the skipped step to the server', async () => {
    const user = userEvent.setup();
    const { taskApi } = await openMorningRun(toTask('breakfast', 'Breakfast', [5, 20]));
    const markStepDone = jest.spyOn(taskApi, 'markStepDone');

    await user.press(screen.getByRole('button', { name: 'Skip' }));
    const timeLeft = screen.getByRole('timer', { name: 'Time left' });

    expect(timeLeft).toHaveTextContent(/^20:00$|^19:5\d$/);
    expect(markStepDone).not.toHaveBeenCalled();
  });

  it('shows "skipped" in the row of the skipped step, and moves the end time from 07:09 to 07:08', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-21T12:00:00.000Z') });
    const user = userEvent.setup();
    const makeBed = toRunTask('Make bed', [
      { title: 'Straighten sheet', estimateSeconds: 60 },
      { title: 'Fold blanket', estimateSeconds: 180 },
      { title: 'Shake pillow', estimateSeconds: 300 },
    ]);
    await openTimedRun([toRoutine('morning', 'Morning routine', [makeBed])], [makeBed]);
    const endBefore = screen.queryByText('ends 07:09');

    await user.press(screen.getByRole('button', { name: 'Skip' }));
    const endAfter = screen.queryByText('ends 07:08');
    await openRunRows(user, 'Next Shake pillow');

    const rows = getRunRows();
    expect(endBefore).not.toBeNull();
    expect(endAfter).not.toBeNull();
    expect(rows[1]).toHaveTextContent('Straighten sheetskipped1 min');
    expect(within(rows[1]!).queryByLabelText('Done')).not.toBeOnTheScreen();
  });

  it('goes to the next task with "Skip the whole task"', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-21T12:00:00.000Z') });
    const user = userEvent.setup();
    const makeBed = toRunTask('Make bed', [
      { title: 'Straighten sheet', estimateSeconds: 60 },
      { title: 'Fold blanket', estimateSeconds: 180 },
    ]);
    const shower = toRunTask('Shower');
    await openTimedRun(
      [toRoutine('morning', 'Morning routine', [makeBed, shower])],
      [makeBed, shower]
    );

    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Skip the whole task' }));

    expect(getCurrentStep().getAllByText('Shower')).not.toHaveLength(0);
    expect(screen.queryByRole('menuitem')).not.toBeOnTheScreen();
  });

  it('completes the run when you skip its last task', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('breakfast', 'Breakfast', [5, 20]));

    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Skip the whole task' }));

    expect(screen.queryByRole('button', { name: 'Done' })).not.toBeOnTheScreen();
    expect(screen.queryByRole('timer', { name: 'Time left' })).not.toBeOnTheScreen();
  });

  it('shows Resume and Stop in place of Pause and Skip while the run is paused', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));

    await user.press(screen.getByRole('button', { name: 'Pause' }));

    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Stop' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Skip' })).not.toBeOnTheScreen();
  });
});
