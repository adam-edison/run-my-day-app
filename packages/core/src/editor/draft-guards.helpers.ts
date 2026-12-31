import { typedChangeSaveDelayMilliseconds } from '../task-editor/task-editor-delays.domain';
import { toRetryDelay } from './editor-regions.helpers';
import type { DraftGuardInput } from './editor.domain';

export const draftSaveDelays = {
  typedChangeSaveDelay: typedChangeSaveDelayMilliseconds,
  retryDelay: toRetryDelay,
};

export function toDraftGuards<Draft>(isInvalid: (draft: Draft) => boolean) {
  return {
    isDraftInvalid: ({ context }: DraftGuardInput<Draft>) => isInvalid(context.draft),
    isEventDraftInvalid: ({ event }: DraftGuardInput<Draft>) =>
      event.draft !== undefined && isInvalid(event.draft),
    isTypedChange: ({ event }: DraftGuardInput<Draft>) => event.timing === 'typed',
  };
}
