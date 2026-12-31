import { screen, within } from 'expo-router/testing-library';

import { RunHistoryFake } from '../../_fakes/history/run-history.fake';

const step = { taskId: 'tabata', estimateSeconds: 5, realSeconds: 5, outcome: 'done' as const };

export async function toTabataHistory(): Promise<RunHistoryFake> {
  const history = new RunHistoryFake();
  const run = { runId: 'run', routineId: 'morning', routineName: 'Morning routine' };
  await history.recordRunStart({ ...run, startedAt: '2026-12-18T14:00:00.000Z' });
  await history.recordRunEnd({
    ...run,
    endedAt: '2026-12-18T14:00:10.000Z',
    outcome: 'complete',
    stepRuns: [toWork(1), toWork(2)],
    pauseChanges: [],
    extensions: [],
  });
  return history;
}

export function readHistoryRows(): string[] {
  const list = within(screen.getByLabelText('History'));
  return list.getAllByRole('button').map(row => String(row.props.accessibilityLabel));
}

function toWork(roundNumber: number) {
  return {
    ...step,
    stepId: 'work',
    startedAt: `2026-12-18T14:00:0${(roundNumber - 1) * 5}.000Z`,
    pausedSeconds: roundNumber === 2 ? 25 : 0,
    addedSeconds: roundNumber === 2 ? 60 : 0,
    place: {
      position: roundNumber - 1,
      entryKey: '0:tabata',
      routines: [],
      groups: [{ id: 'round', name: 'Round', roundNumber, roundCount: 2 }],
      loopNumber: 1,
      loopCount: 1,
    },
  };
}
