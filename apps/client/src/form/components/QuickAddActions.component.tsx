import Pencil from 'lucide-react-native/icons/pencil';
import { Pressable, Text, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { QuickAddActionsProps } from '../quick-add.domain';

export function QuickAddActions({ addLabel, canAdd, onAdd, onAddAndOpen }: QuickAddActionsProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={styles.actions}>
      <Pressable
        role="button"
        aria-label="Add and open the editor"
        disabled={!canAdd}
        style={[styles.open, !canAdd && styles.disabled]}
        onPress={onAddAndOpen}
      >
        <Pencil size={17} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      </Pressable>
      <Pressable
        role="button"
        aria-label={addLabel}
        disabled={!canAdd}
        style={[styles.add, !canAdd && styles.disabled]}
        onPress={onAdd}
      >
        <Text style={styles.addText}>Add</Text>
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  actions: { flexDirection: 'row', gap: 6, marginLeft: 'auto' },
  open: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 42,
    height: 38,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
  },
  add: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    paddingHorizontal: 14,
    borderRadius: radius.base,
    backgroundColor: colors.primary,
  },
  addText: {
    color: colors.primaryForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.button,
  },
  disabled: { opacity: 0.42 },
}));
