import { or, stateIn } from 'xstate';

import type { ArchiveRegionInput } from './editor.domain';
import { toArchiveDialogStates, toAutosaveGuards } from './editor-regions.helpers';

export function toArchiveRegion<
  Archive extends string,
  Restore extends string,
  Input,
  const Answers,
>(
  machineId: string,
  { archive, restore, input, on }: ArchiveRegionInput<Archive, Restore, Input, Answers>
) {
  const archiveDialogStates = toArchiveDialogStates(machineId);
  const { isSaved } = toAutosaveGuards(machineId);
  const isUnsavable = or([
    stateIn(`#${machineId}.open.autosave.invalid`),
    stateIn(`#${machineId}.open.autosave.refused`),
  ]);

  return {
    initial: 'closed',
    states: {
      ...archiveDialogStates,
      closed: {
        ...archiveDialogStates.closed,
        on: {
          ...archiveDialogStates.closed.on,
          restoreRequested: { target: 'restoring', actions: 'clearErrors' },
        },
      },
      confirmingArchive: {
        on: {
          archiveCanceled: 'closed',
          archiveConfirmed: { target: 'archiving', actions: 'clearErrors' },
        },
      },
      archiving: {
        initial: 'awaitingSave',
        states: {
          awaitingSave: { always: { guard: or([isSaved, isUnsavable]), target: 'sending' } },
          sending: { invoke: { src: archive, input } },
        },
        on,
      },
      restoring: { invoke: { src: restore, input }, on },
    },
  } as const;
}
