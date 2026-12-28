import { PageMessage } from '../../layout/components/PageMessage.component';
import type { BlockEditorMessageProps } from '../block.domain';

export function BlockEditorMessage({ hasFailed, error, onRetry }: BlockEditorMessageProps) {
  if (!hasFailed) {
    return <PageMessage kind="loading" message="Loading your block…" />;
  }

  return (
    <PageMessage
      kind="failed"
      message={error ?? 'Your block could not be loaded.'}
      onRetry={error === null ? onRetry : undefined}
    />
  );
}
