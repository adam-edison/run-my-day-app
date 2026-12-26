import { Link } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth } from '../../theme/theme.domain';

export function WholeDayLink() {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Link href="/day" asChild>
      <Pressable style={StyleSheet.flatten(styles.row)}>
        <ThemedText style={styles.name}>See the whole day</ThemedText>
        <ChevronRight
          size={18}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </Pressable>
    </Link>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    paddingLeft: 20,
    paddingRight: 16,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  name: { flex: 1, fontFamily: fontFamily.medium, fontSize: 15.5 },
}));
