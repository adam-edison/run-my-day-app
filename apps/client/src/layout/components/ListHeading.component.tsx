import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import { cardPadding, listHeadingHeight, type ListHeadingProps } from '../layout.domain';

export function ListHeading({ title }: ListHeadingProps) {
  const styles = useStyles();

  return (
    <View style={styles.header}>
      <ThemedText role="heading" aria-level={2} variant="muted" style={styles.title}>
        {title}
      </ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  header: {
    height: listHeadingHeight,
    paddingTop: 9,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  title: { fontFamily: fontFamily.semibold, fontSize: fontSize.caption, lineHeight: 17 },
}));
