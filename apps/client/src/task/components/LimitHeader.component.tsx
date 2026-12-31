import { View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { LimitHeaderProps } from '../task.domain';

export function LimitHeader({ title, text }: LimitHeaderProps) {
  const styles = useStyles();

  return (
    <View style={styles.header}>
      <ThemedText role="heading" aria-level={2} style={styles.title}>
        {title}
      </ThemedText>
      {text !== null && (
        <ThemedText variant="muted" numberOfLines={2} style={styles.text}>
          {text}
        </ThemedText>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    height: rowMinHeight,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  title: { flexShrink: 0, fontFamily: fontFamily.semibold, fontSize: 14 },
  text: { flexShrink: 1, minWidth: 0, fontSize: 13, lineHeight: 17, textAlign: 'right' },
}));
