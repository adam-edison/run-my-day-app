import type { RoutineRunEvent } from '@run-my-day/core/routine-run';
import type { StoredOutboxEntry } from '@run-my-day/core/sync';
import { useEffect, useRef } from 'react';

import { useAppClients } from '../../app.context';
import { isTaskEditorRejection } from '../../task/task.messages';
import type { RefusedStepRead } from '../routine-run.domain';

export function useRefusedRunSteps(
  stepIds: string[],
  onRefusal: (event: RoutineRunEvent) => void
): void {
  const { deviceData } = useAppClients();
  const notedEntryIds = useRef(new Set<string>());

  useEffect(() => {
    const read = { deviceData, stepIds, notedEntryIds: notedEntryIds.current, onRefusal };
    void noteEarlierRefusals(read);
    return deviceData.subscribe(event => {
      if (event === 'refusalRecorded') {
        void sendRefusedSteps(read);
      }
    });
  }, [deviceData, stepIds, onRefusal]);
}

async function noteEarlierRefusals({ deviceData, notedEntryIds }: RefusedStepRead): Promise<void> {
  const { outbox } = await deviceData.whenOpen();
  const refused = outbox.readRefusedEntries();
  refused.forEach(entry => notedEntryIds.add(entry.id));
}

async function sendRefusedSteps({
  deviceData,
  stepIds,
  notedEntryIds,
  onRefusal,
}: RefusedStepRead): Promise<void> {
  const { outbox } = await deviceData.whenOpen();
  const refused = outbox.readRefusedEntries();
  const newRefusals = refused.filter(entry => !notedEntryIds.has(entry.id));
  newRefusals.forEach(entry => {
    notedEntryIds.add(entry.id);
    sendStepRefusal(entry, stepIds, onRefusal);
  });
}

function sendStepRefusal(
  { change, refusal }: StoredOutboxEntry,
  stepIds: string[],
  onRefusal: (event: RoutineRunEvent) => void
): void {
  const isStepChange = change.type === 'markStepDone' || change.type === 'interruptStep';

  if (!isStepChange || refusal === null || !isTaskEditorRejection(refusal)) {
    return;
  }

  const { stepId } = change.request;

  if (stepIds.includes(stepId)) {
    onRefusal({ type: 'stepRefused', stepId, rejection: refusal });
  }
}
