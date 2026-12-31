import {
  isChosenViewSaved,
  type TaskViewPickerEvent,
  type TaskViewPickerSnapshot,
  toDraftQuery,
} from '@run-my-day/core/task-view-picker';
import { useState } from 'react';

import type { ViewLimitProps } from '../task-view.domain';

export function useViewLimit(
  { context }: TaskViewPickerSnapshot,
  send: (event: TaskViewPickerEvent) => void
): ViewLimitProps {
  const [isOpen, setOpen] = useState(false);
  const { limit = null } = toDraftQuery(context);
  return {
    limit,
    isOffered: isChosenViewSaved(context) || limit !== null,
    isOpen,
    onOpen: () => setOpen(true),
    onClose: () => setOpen(false),
    onChange: nextLimit => send({ type: 'limitEdited', limit: nextLimit }),
  };
}
