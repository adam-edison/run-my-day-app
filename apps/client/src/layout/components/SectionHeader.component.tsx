import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import { cardPadding, type SectionHeaderProps } from '../layout.domain';

export function SectionHeader({ ref, title, detail, children }: SectionHeaderProps) {
  const styles = useStyles();

  return (
    <View ref={ref} style={styles.header}>
      <ThemedText role="heading" aria-level={2} style={styles.title}>
        {title}
      </ThemedText>
      <ThemedText variant="muted" numberOfLines={1} style={styles.detail}>
        {detail}
      </ThemedText>
      {children}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 42,
    paddingLeft: cardPadding,
    paddingRight: 4,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  title: { fontFamily: fontFamily.semibold },
  detail: { flex: 1, minWidth: 0, fontSize: fontSize.caption },
}));
