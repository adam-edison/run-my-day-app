import { Link } from 'expo-router';
import ExternalLink from 'lucide-react-native/icons/external-link';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';

const linkHeight = 44;

export function BraveSettingLink() {
  const styles = useStyles();
  const { primaryForeground } = useThemeColors();

  return (
    <Link href="/brave-music-folders" target="_blank" rel="noopener noreferrer" style={styles.link}>
      Show me how
      <ExternalLink size={16} color={primaryForeground} strokeWidth={iconStrokeWidth} aria-hidden />
    </Link>
  );
}

const useStyles = themedStyles(colors => ({
  link: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: linkHeight,
    borderRadius: radius.base,
    backgroundColor: colors.primary,
    color: colors.primaryForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
  },
}));
