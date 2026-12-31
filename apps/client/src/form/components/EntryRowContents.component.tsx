import { OverduePill } from '../../task/components/OverduePill.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth } from '../../theme/theme.domain';
import type { EntryRowContentsProps } from '../row-controls.domain';

export function EntryRowContents({
  icon: Icon,
  name,
  warning = null,
  text,
  isQuiet,
}: EntryRowContentsProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <>
      <Icon size={17} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      <ThemedText numberOfLines={2} style={[styles.name, isQuiet && styles.quietName]}>
        {name}
      </ThemedText>
      {warning !== null && <OverduePill text={warning} />}
      <ThemedText variant="muted" numberOfLines={1} style={styles.text}>
        {text}
      </ThemedText>
    </>
  );
}

const useStyles = themedStyles(colors => ({
  name: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamily.semibold,
    lineHeight: 20,
    overflowWrap: 'anywhere',
  },
  quietName: { color: colors.mutedForeground },
  text: { flexShrink: 0, paddingLeft: 1, fontSize: 13.5, lineHeight: 18 },
}));
