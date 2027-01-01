import type { TaskEditorActor } from '@run-my-day/core/task-editor';

import { useTimedValue } from '../../layout/hooks/use-timed-value.hook';
import type { SplitNotice } from '../step-split.domain';
import { toSplitText } from '../step-split.messages';

const noticeMilliseconds = 6000;

export function useSplitNotice(actor: TaskEditorActor) {
  const { value, show, clear } = useTimedValue<SplitNotice>(noticeMilliseconds);
  const isLatest = value?.entry === readLatestEntry(actor);

  return {
    message: value !== null && isLatest ? `${toSplitText(value.count)}.` : null,
    show: (count: number) => show({ count, entry: readLatestEntry(actor) }),
    close: clear,
  };
}

function readLatestEntry(actor: TaskEditorActor): SplitNotice['entry'] {
  return actor.getSnapshot().context.undoEntries.at(-1);
}
