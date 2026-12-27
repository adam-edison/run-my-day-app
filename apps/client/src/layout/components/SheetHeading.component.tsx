import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import { cardPadding, type SheetHeadingProps } from '../layout.domain';

export function SheetHeading({ title }: SheetHeadingProps) {
  const styles = useStyles();

  return (
    <ThemedText role="heading" aria-level={3} variant="muted" style={styles.heading}>
      {title}
    </ThemedText>
  );
}

const useStyles = themedStyles(() => ({
  heading: {
    paddingTop: 11,
    paddingHorizontal: cardPadding,
    paddingBottom: 5,
    fontFamily: fontFamily.semibold,
    fontSize: 13.5,
  },
}));
