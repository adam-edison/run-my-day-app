import { Link } from 'expo-router';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';

export function BraveSettingLink() {
  const styles = useStyles();

  return (
    <Link href="/brave-music-folders" target="_blank" rel="noopener noreferrer" style={styles.link}>
      Show me how
    </Link>
  );
}

const useStyles = themedStyles(colors => ({
  link: {
    flexShrink: 0,
    paddingHorizontal: 8,
    paddingVertical: 12,
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: 13.5,
  },
}));
