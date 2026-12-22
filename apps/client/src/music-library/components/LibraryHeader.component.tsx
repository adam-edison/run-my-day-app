import { CardSection } from '../../layout/components/CardSection.component';
import { ListTools } from '../../list-query/components/ListTools.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, spacing } from '../../theme/theme.domain';
import type { LibraryHeaderProps } from '../music-library.domain';

export function LibraryHeader({ view, countText, toolsProps }: LibraryHeaderProps) {
  const styles = useStyles();
  const hasTracks = view === 'tracks' || view === 'noMatch';

  return (
    <CardSection position="top" style={styles.card}>
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        Library
      </ThemedText>
      {hasTracks && <ListTools {...toolsProps} />}
      {hasTracks && (
        <ThemedText variant="muted" aria-live="polite" style={styles.count}>
          {countText}
        </ThemedText>
      )}
    </CardSection>
  );
}

const useStyles = themedStyles(() => ({
  card: { marginTop: spacing.lg, gap: spacing.md },
  count: { fontSize: fontSize.caption },
}));
