import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import { overduePillPadding, type OverduePillProps } from '../due.domain';

const pillHeight = 18;
const largePillLineHeight = 22;

export function OverduePill({ text, isLarge = false }: OverduePillProps) {
  const styles = useStyles();
  return (
    <ThemedText
      numberOfLines={isLarge ? undefined : 1}
      style={[styles.pill, isLarge && styles.largePill]}
    >
      {text}
    </ThemedText>
  );
}

const useStyles = themedStyles(colors => ({
  pill: {
    height: pillHeight,
    lineHeight: pillHeight,
    paddingHorizontal: overduePillPadding,
    borderRadius: radius.pill,
    backgroundColor: colors.destructiveTint,
    color: colors.destructive,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.caption,
    overflow: 'hidden',
  },
  largePill: { height: 'auto', lineHeight: largePillLineHeight, fontSize: fontSize.body },
}));
