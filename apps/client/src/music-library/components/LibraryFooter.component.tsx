import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { LibraryFooterProps } from '../music-library.domain';
import { TrackPager } from './TrackPager.component';

export function LibraryFooter({ view, onRetry, ...pagerProps }: LibraryFooterProps) {
  const styles = useStyles();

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
    <View style={styles.contents}>
      {view === 'empty' ? <EmptyLibrary /> : <TrackPager {...pagerProps} />}
    </View>
  );
}

function EmptyLibrary() {
  const styles = useStyles();
  const router = useRouter();

  return (
    <>
      <ThemedText style={styles.emptyTitle}>No tracks yet</ThemedText>
      <ThemedText variant="muted">
        Add a music folder in Settings and scan it to see your tracks here.
      </ThemedText>
      <Button
        title="Open Music Library settings"
        variant="primary"
        onPress={() => router.push('/settings')}
      />
    </>
  );
}

const useStyles = themedStyles(() => ({
  contents: { gap: spacing.md, padding: cardPadding },
  emptyTitle: { fontFamily: fontFamily.semibold, fontSize: fontSize.button },
}));
