import { screen, userEvent } from '@testing-library/react-native';

import { RunLogApiFake } from '../../_fakes/routine-run/run-log-api.fake';
import { getOnlyHostElement } from '../../_fixtures/host-element';
import {
  getCurrentStep,
  openTimedRun,
  startAgain,
  stopPausedRun,
  toRunTask,
} from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';
import { pressEscape, withWebDocument } from '../../_fixtures/web-platform';

describe('the question before a run stops', () => {
  it('keeps the run paused when it is closed with its X, Escape, or a press outside it', async () => {
    await withWebDocument(async () => {
      const user = userEvent.setup();
      const shower = toRunTask('Shower');
      const { taskApi } = await openTimedRun(
        [toRoutine('morning', 'Morning routine', [shower])],
        [shower]
      );
      await user.press(screen.getByRole('button', { name: 'Pause' }));
      const closings = [
        () => user.press(screen.getByRole('button', { name: 'Close' })),
        () => pressEscape(),
        () => user.press(getOnlyHostElement(node => node.props.tabIndex === -1)),
      ];

      for (const close of closings) {
        await user.press(screen.getByRole('button', { name: 'Stop' }));
        expect(screen.getByLabelText('Stop Morning routine?')).toBeOnTheScreen();

        await close();

        expect(screen.queryByLabelText('Stop Morning routine?')).not.toBeOnTheScreen();
        expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
      }

      expect(taskApi.tasks[0]?.steps[0]?.status).toBe('ready');
    });
  });

  it('keeps a step done that was marked done elsewhere before the run stops in it', async () => {
    const user = userEvent.setup();
    const kitchen = toRunTask('Clean kitchen', [
      { title: 'Counters', estimateSeconds: 300 },
      { title: 'Floor', estimateSeconds: 600 },
    ]);
    const { taskApi } = await openTimedRun(
      [toRoutine('cleaning', 'Cleaning', [kitchen])],
      [kitchen]
    );
    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await taskApi.markStepDone({
      id: 'Clean kitchen',
      stepId: 'Clean kitchen-0',
      timeSpentSeconds: 60,
    });

    await stopPausedRun(user, 'Cleaning');
    await startAgain(user, 'Cleaning');

    expect(getCurrentStep().getByRole('heading', { name: 'Floor' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'All steps' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps.map(step => step.status)).toEqual(['done', 'ready']);
  });

  it('stops without an error when the server cannot record the end, and starts the step over in the next run', async () => {
    const user = userEvent.setup();
    const shower = toRunTask('Shower');
    const runLogApi = new RunLogApiFake();
    const recordRunEnd = jest.spyOn(runLogApi, 'recordRunEnd');
    recordRunEnd.mockRejectedValue(new Error('Offline'));
    const { taskApi } = await openTimedRun(
      [toRoutine('morning', 'Morning routine', [shower])],
      [shower],
      runLogApi
    );
    await user.press(screen.getByRole('button', { name: 'Pause' }));

    await stopPausedRun(user, 'Morning routine');

    expect(recordRunEnd).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();

    await startAgain(user, 'Morning routine');

    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent('5:00');
    expect(taskApi.tasks[0]?.steps[0]?.status).toBe('ready');
  });
});
