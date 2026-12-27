import { PageMessage } from '../../layout/components/PageMessage.component';
import type { PlaylistLoadMessageProps } from '../playlist.domain';

export function PlaylistLoadMessage({ phase, onRetry }: PlaylistLoadMessageProps) {
  if (phase === 'loading') {
    return <PageMessage kind="loading" message="Loading your playlists…" />;
  }

  return (
    <PageMessage kind="failed" message="Your playlists could not be loaded." onRetry={onRetry} />
  );
}
