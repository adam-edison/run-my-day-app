import { assertEvent, assign, setup } from 'xstate';

import { fromAttempt } from '../screen/attempt.helpers';
import { toScreenRefreshingStates } from '../screen/screen-loading.helpers';
import type {
  LabelListApiInterface,
  LabelScreenEvent,
  LabelScreenMachineTypes,
} from './label-screen.domain';

export function createLabelScreenMachine(labelApi: LabelListApiInterface) {
  return setup({
    types: {} as LabelScreenMachineTypes,
    actors: { loadLabels: createLabelsLoadRequest(labelApi) },
    actions: {
      recordLabels: assign(({ event }) => {
        assertEvent(event, 'loaded');
        return { labels: event.labels, labelledTasks: event.labelledTasks };
      }),
    },
  }).createMachine({
    context: { labels: [], labelledTasks: [] },
    initial: 'loading',
    states: toScreenRefreshingStates('loadLabels', 'recordLabels'),
  });
}

function createLabelsLoadRequest(labelApi: LabelListApiInterface) {
  return fromAttempt<LabelScreenEvent, unknown>((_input, signal) =>
    attemptLabelsLoad(labelApi, signal)
  );
}

async function attemptLabelsLoad(
  labelApi: LabelListApiInterface,
  signal: AbortSignal
): Promise<LabelScreenEvent> {
  try {
    const labels = await labelApi.listLabels(signal);
    const labelledTasks = await labelApi.listLabelledTasks(signal);
    return { type: 'loaded', labels, labelledTasks };
  } catch {
    return { type: 'loadFailed' };
  }
}
