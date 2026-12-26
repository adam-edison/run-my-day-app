import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import { View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import type { MusicNoticeProps } from '../music-library.domain';

export function MusicNotice({ text, isAlert = false, children }: MusicNoticeProps) {
  const styles = useStyles();
  const { destructive } = useThemeColors();

  return (
    <View style={styles.notice}>
      <TriangleAlert size={17} color={destructive} strokeWidth={iconStrokeWidth} aria-hidden />
      <ThemedText role={isAlert ? 'alert' : undefined} style={styles.text}>
        {text}
      </ThemedText>
      {children}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    paddingLeft: cardPadding,
    paddingRight: 4,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.now,
  },
  text: { flex: 1, minWidth: 0, fontSize: fontSize.label, lineHeight: 19 },
}));
