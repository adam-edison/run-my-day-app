import { View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { rowMinHeight } from '../../theme/theme.domain';

export function NoPlanViewBlocks({ text }: { text: string }) {
  const styles = useStyles();

  return (
    <View style={styles.row}>
      <ThemedText variant="muted">{text}</ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    justifyContent: 'center',
    height: rowMinHeight,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
}));
