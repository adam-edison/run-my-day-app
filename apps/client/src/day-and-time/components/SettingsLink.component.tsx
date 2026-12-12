import { Link } from 'expo-router';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';

export function SettingsLink() {
  const styles = useStyles();

  return (
    <Link href="/settings" role="link" style={styles.link}>
      Settings
    </Link>
  );
}

const useStyles = themedStyles(colors => ({
  link: {
    color: colors.accentForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    textDecorationLine: 'underline',
  },
}));
