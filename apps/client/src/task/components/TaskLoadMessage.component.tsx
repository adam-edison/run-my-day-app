import { PageMessage } from '../../layout/components/PageMessage.component';
import type { TaskLoadMessageProps } from '../task.domain';
import { toTaskLoadErrorMessage } from '../task.messages';

export function TaskLoadMessage({ state, onRetry }: TaskLoadMessageProps) {
  return state.phase === 'loading' ? (
    <PageMessage kind="loading" message="Loading your task…" />
  ) : (
    <PageMessage
      kind="failed"
      message={toTaskLoadErrorMessage(state)}
      onRetry={state.rejection === null ? onRetry : undefined}
    />
  );
}
