import { screen, within } from '@testing-library/react-native';

import { toRoutine } from '../routine/routine-editor';
import { openTimedRun, passSeconds, toRunTask } from './timed-run';

export async function openWashRun(vacuumSeconds: number) {
  const laundry = toRunTask('Laundry', [
    { title: 'Load washer', estimateSeconds: 10 },
    { title: 'Wash', estimateSeconds: 120, runsInBackground: true },
    { title: 'Load dryer', estimateSeconds: 60 },
  ]);
  const vacuum = toRunTask('Vacuum', [{ title: 'Vacuum', estimateSeconds: vacuumSeconds }]);
  const housework = toRoutine('housework', 'Housework', [laundry, vacuum]);
  const run = await openTimedRun([housework], [laundry, vacuum]);
  await passSeconds(10);
  return run;
}

export function getBackgroundLine() {
  return screen.getByRole('button', { name: /^Background, / });
}

export function getWaitingSheet() {
  return within(screen.getByLabelText('Waiting'));
}
