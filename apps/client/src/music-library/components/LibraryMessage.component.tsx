import { useRouter } from 'expo-router';

import { PageMessage } from '../../layout/components/PageMessage.component';
import type { LibraryMessageProps } from '../music-library.domain';

export function LibraryMessage({ view, onRetry }: LibraryMessageProps) {
  const router = useRouter();

  if (view === 'loading') {
    return <PageMessage kind="loading" message="Loading your tracks…" />;
  }

  if (view === 'loadFailed') {
    return (
      <PageMessage kind="failed" message="Your tracks could not be loaded." onRetry={onRetry} />
    );
  }

  if (view === 'noMatch') {
    return <PageMessage kind="empty" message="No tracks match the search and filters." />;
  }

  return (
    <PageMessage
      kind="empty"
      message="No tracks yet. Add a music folder and scan it."
      addAction={{
        title: 'Open music folders',
        onPress: () => router.push('/settings/music-library'),
      }}
    />
  );
}
