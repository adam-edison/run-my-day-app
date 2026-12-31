import { screen, userEvent, within } from '@testing-library/react-native';

import { openWashRun } from '../../_fixtures/routine-run/background-run';
import { openTimedRun, passSeconds, toRunTask } from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T20:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the button "Open the step" of a run', () => {
  it('opens the page of the step that runs, and the run goes on', async () => {
    const user = userEvent.setup();
    const task = toRunTask('Clean kitchen', [
      { title: 'Counters', estimateSeconds: 60 },
      { title: 'Floor', estimateSeconds: 300 },
    ]);
    await openTimedRun([toRoutine('evening', 'Evening routine', [task])], [task]);
    await passSeconds(60);

    await user.press(screen.getByRole('button', { name: 'Open the step' }));

    expect(screen).toHavePathname(`/tasks/${task.id}/steps/${task.steps[1]?.id}`);
    expect(screen.getByRole('link', { name: /^Open the run of .*, Floor, / })).toBeOnTheScreen();
  });

  it('opens the page of the step that the run waits for in the background', async () => {
    const user = userEvent.setup();
    await openWashRun(60);
    await passSeconds(60);

    const waiting = within(screen.getByLabelText('Waiting'));
    await user.press(waiting.getByRole('button', { name: 'Open the step' }));

    expect(screen).toHavePathname('/tasks/Laundry/steps/Laundry-1');
  });
});
