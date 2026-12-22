import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useMusicLibrary } from '../hooks/use-music-library.hook';
import { SUPPORT_TEXTS } from '../music-library.messages';
import { BraveSettingLink } from './BraveSettingLink.component';
import { MusicFolderList } from './MusicFolderList.component';
import { MusicLoadFailure } from './MusicLoadFailure.component';

export function MusicFoldersScreen() {
  const { state, support, retryLoad, ...actions } = useMusicLibrary();

  if (support !== 'supported') {
    return (
      <MusicLibraryCard>
        <ThemedText variant="muted">{SUPPORT_TEXTS[support]}</ThemedText>
        {support === 'needsBraveSetting' && <BraveSettingLink />}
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
        <MusicLoadFailure retryLoad={retryLoad} />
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
