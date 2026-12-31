import { PageMessage } from '../../layout/components/PageMessage.component';
import { useOpenRoutine } from '../routine-editor.context';
import { toRoutineEditorError } from '../routine.messages';

export function RoutineLoadMessage() {
  const { state, retryLoad } = useOpenRoutine();
  const { phase, rejection } = state;

  if (phase === 'loading') {
    return <PageMessage kind="loading" message="Loading your routine…" />;
  }

  return (
    <PageMessage
      kind="failed"
      message={toRoutineEditorError(rejection, null) ?? 'Your routine could not be loaded.'}
      onRetry={rejection === null ? retryLoad : undefined}
    />
  );
}
