import { useRouter } from 'expo-router';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { CardSection } from '../../layout/components/CardSection.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { LibraryFooterProps } from '../music-library.domain';
import { TrackPager } from './TrackPager.component';

export function LibraryFooter({ view, onRetry, ...pagerProps }: LibraryFooterProps) {
  const styles = useStyles();

  return (
    <CardSection position="bottom" style={styles.card}>
      {view === 'loading' && <ThemedText aria-live="polite">Loading your tracks…</ThemedText>}
      {view === 'loadFailed' && (
        <>
          <FormErrorMessage message="Your tracks could not be loaded." />
          <Button title="Try again" onPress={onRetry} />
        </>
      )}
      {view === 'empty' && <EmptyLibrary />}
      {view === 'noMatch' && (
        <ThemedText aria-live="polite">No tracks match the search and filters.</ThemedText>
      )}
      {view === 'tracks' && <TrackPager {...pagerProps} />}
    </CardSection>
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
  card: { gap: spacing.md, paddingTop: spacing.xs },
  emptyTitle: { fontFamily: fontFamily.semibold, fontSize: fontSize.button },
}));
