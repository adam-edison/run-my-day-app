import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { TooLongHeaderProps } from '../task.domain';
import { toRaiseLimitText, TOO_LONG_TITLE } from '../limit-parts.messages';

export function TooLongHeader({ fittingLimit, onRaiseLimit }: TooLongHeaderProps) {
  const styles = useStyles();

  return (
    <View style={styles.header}>
      <ThemedText role="heading" aria-level={2} style={styles.title}>
        {TOO_LONG_TITLE}
      </ThemedText>
      <Button
        title={toRaiseLimitText(fittingLimit)}
        size="small"
        onPress={() => onRaiseLimit(fittingLimit)}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: rowMinHeight,
    paddingLeft: cardPadding,
    paddingRight: 11,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  title: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold, fontSize: 14 },
}));
