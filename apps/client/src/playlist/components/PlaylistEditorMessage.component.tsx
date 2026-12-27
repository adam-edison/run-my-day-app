import { PageMessage } from '../../layout/components/PageMessage.component';
import type { PlaylistEditorMessageProps } from '../playlist.domain';

export function PlaylistEditorMessage({ phase, error, onRetry }: PlaylistEditorMessageProps) {
  if (phase === 'loading') {
    return <PageMessage kind="loading" message="Loading your playlist…" />;
  }

  return (
    <PageMessage
      kind="failed"
      message={error ?? 'Your playlist could not be loaded.'}
      onRetry={error === null ? onRetry : undefined}
    />
  );
}
