import type { RunListEvent } from '@run-my-day/core/routine-run';
import type { StoredOutboxEntry } from '@run-my-day/core/sync';
import { useEffect, useRef } from 'react';

import { useAppClients } from '../../app.context';
import { isTaskEditorRejection } from '../../task/task.messages';
import type { RefusedStepRead } from '../routine-run.domain';

export function useRefusedRunSteps(onRefusal: (event: RunListEvent) => void): void {
  const { deviceData } = useAppClients();
  const notedEntryIds = useRef(new Set<string>());

  useEffect(() => {
    const read = { deviceData, notedEntryIds: notedEntryIds.current, onRefusal };
    void noteEarlierRefusals(read);
    return deviceData.subscribe(event => {
      if (event === 'refusalRecorded') {
        void sendRefusedSteps(read);
      }
    });
  }, [deviceData, onRefusal]);
}

async function noteEarlierRefusals({ deviceData, notedEntryIds }: RefusedStepRead): Promise<void> {
  const { outbox } = await deviceData.whenOpen();
  const refused = outbox.readRefusedEntries();
  refused.forEach(entry => notedEntryIds.add(entry.id));
}

async function sendRefusedSteps({
  deviceData,
  notedEntryIds,
  onRefusal,
}: RefusedStepRead): Promise<void> {
  const { outbox } = await deviceData.whenOpen();
  const refused = outbox.readRefusedEntries();
  const newRefusals = refused.filter(entry => !notedEntryIds.has(entry.id));
  newRefusals.forEach(entry => {
    notedEntryIds.add(entry.id);
    sendStepRefusal(entry, onRefusal);
  });
}

function sendStepRefusal(
  { change, refusal }: StoredOutboxEntry,
  onRefusal: (event: RunListEvent) => void
): void {
  if (change.type !== 'markStepDone' || refusal === null || !isTaskEditorRejection(refusal)) {
    return;
  }

  onRefusal({ type: 'stepRefused', stepId: change.request.stepId, rejection: refusal });
}
