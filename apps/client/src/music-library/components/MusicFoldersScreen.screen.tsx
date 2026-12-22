import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useMusicLibrary } from '../hooks/use-music-library.hook';
import { MusicFolderList } from './MusicFolderList.component';

export function MusicFoldersScreen() {
  const { state, isSupported, retryLoad, ...actions } = useMusicLibrary();

  if (!isSupported) {
    return (
      <MusicLibraryCard>
        <ThemedText variant="muted">
          This browser can&apos;t read music folders. Use Chrome on Android or a computer.
        </ThemedText>
      </MusicLibraryCard>
    );
  }

  if (state.phase === 'closed' || state.phase === 'loading') {
    return (
      <MusicLibraryCard>
        <ThemedText aria-live="polite">Loading your music folders…</ThemedText>
      </MusicLibraryCard>
    );
  }

  if (state.phase === 'loadFailed') {
    return (
      <MusicLibraryCard>
        <FormErrorMessage message="Your music folders could not be loaded." />
        <Button title="Try again" onPress={retryLoad} />
      </MusicLibraryCard>
    );
  }

  return (
    <MusicLibraryCard>
      <MusicFolderList state={state} {...actions} />
    </MusicLibraryCard>
  );
}

function MusicLibraryCard({ children }: { children: ReactNode }) {
  return (
    <Card role="region" aria-label="Music Library" style={styles.card}>
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        Music Library
      </ThemedText>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
});
