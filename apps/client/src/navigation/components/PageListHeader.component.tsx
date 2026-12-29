import { View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import { type PageListHeaderProps, pageListHeaderHeight } from '../page-list.domain';

export function PageListHeader({ label }: PageListHeaderProps) {
  const styles = useStyles();

  return (
    <View style={styles.header}>
      <ThemedText
        role="heading"
        aria-level={2}
        variant="muted"
        numberOfLines={1}
        style={styles.label}
      >
        {label}
      </ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  header: {
    height: pageListHeaderHeight,
    paddingTop: 9,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  label: { fontFamily: fontFamily.semibold, fontSize: fontSize.caption, lineHeight: 17 },
}));
