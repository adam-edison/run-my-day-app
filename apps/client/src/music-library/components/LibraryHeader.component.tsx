import { Card } from '../../layout/components/Card.component';
import { ListTools } from '../../list-query/components/ListTools.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize } from '../../theme/theme.domain';
import type { LibraryHeaderProps } from '../music-library.domain';

export function LibraryHeader({ view, countText, toolsProps }: LibraryHeaderProps) {
  const styles = useStyles();
  const hasTracks = view === 'tracks' || view === 'noMatch';

  if (!hasTracks) {
    return null;
  }

  return (
    <Card>
      <ListTools {...toolsProps} />
      <ThemedText variant="muted" aria-live="polite" style={styles.count}>
        {countText}
      </ThemedText>
    </Card>
  );
}

const useStyles = themedStyles(() => ({
  count: { fontSize: fontSize.caption },
}));
