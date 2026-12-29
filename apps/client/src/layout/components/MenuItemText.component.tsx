import { Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { MenuItemTextProps } from '../menu-item.domain';

export function MenuItemText({ label, explanation, isChosen }: MenuItemTextProps) {
  const styles = useStyles();

  return (
    <View style={styles.texts}>
      <Text style={[styles.label, isChosen && styles.chosenLabel]}>{label}</Text>
      {explanation !== undefined && <Text style={styles.explanation}>{explanation}</Text>}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  texts: { flexGrow: 1, flexShrink: 1 },
  label: {
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.body,
  },
  chosenLabel: { fontFamily: fontFamily.semibold },
  explanation: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.caption,
  },
}));
