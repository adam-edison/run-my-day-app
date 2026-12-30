import { useContext } from 'react';

import { PageMessage } from '../../layout/components/PageMessage.component';
import { CaptureContext } from '../../navigation/capture.context';
import type { TaskListMessageProps } from '../task.domain';
import { TASK_LIST_MESSAGES, toTooLongStepText } from '../task.messages';

export function TaskListMessage({ view, tooLongStep, onRetry }: TaskListMessageProps) {
  const openCapture = useContext(CaptureContext);

  if (view === 'loading') {
    return <PageMessage kind="loading" message={TASK_LIST_MESSAGES.loading} />;
  }

  if (view === 'loadFailed') {
    return <PageMessage kind="failed" message={TASK_LIST_MESSAGES.loadFailed} onRetry={onRetry} />;
  }

  if (view === 'empty') {
    const addAction = { title: 'Add a task', onPress: () => openCapture('task') };
    return <PageMessage kind="empty" message={TASK_LIST_MESSAGES.empty} addAction={addAction} />;
  }

  const message = tooLongStep === null ? TASK_LIST_MESSAGES[view] : toTooLongStepText(tooLongStep);
  return <PageMessage kind="empty" message={message} />;
}
