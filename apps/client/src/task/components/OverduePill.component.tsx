import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import type { OverduePillProps } from '../due.domain';

const pillHeight = 26;
const pillPadding = 10;
const compactPillHeight = 17;
const compactPillPadding = 6;

export function OverduePill({ text, isCompact = false }: OverduePillProps) {
  const styles = useStyles();
  return <ThemedText style={[styles.pill, isCompact && styles.compactPill]}>{text}</ThemedText>;
}

const useStyles = themedStyles(colors => ({
  pill: {
    height: pillHeight,
    lineHeight: pillHeight,
    paddingHorizontal: pillPadding,
    borderRadius: radius.pill,
    backgroundColor: colors.destructiveTint,
    color: colors.destructive,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.caption,
    overflow: 'hidden',
  },
  compactPill: {
    height: compactPillHeight,
    lineHeight: compactPillHeight,
    paddingHorizontal: compactPillPadding,
  },
}));
