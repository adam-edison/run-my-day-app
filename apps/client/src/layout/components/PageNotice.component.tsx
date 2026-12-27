import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import { cardPadding } from '../layout.domain';
import type { PageNoticeProps } from '../setting-row.domain';

export function PageNotice({ text, isAlert = false, children }: PageNoticeProps) {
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
