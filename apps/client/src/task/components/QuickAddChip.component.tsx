import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { QuickAddChipProps } from '../quick-add.domain';

export function QuickAddChip({
  label,
  leading,
  text,
  spokenText = text,
  contents,
  isChosen = false,
  isMenuOpen,
  canChoose,
  onPress,
}: QuickAddChipProps) {
  const styles = useStyles();

  return (
    <Pressable
      role="button"
      aria-label={spokenText === label ? label : `${label}, ${spokenText}`}
      aria-haspopup={isMenuOpen === undefined ? undefined : 'menu'}
      aria-expanded={isMenuOpen}
      disabled={!canChoose}
      style={[styles.value, !canChoose && styles.disabled]}
      onPress={onPress}
    >
      {contents ?? (
        <>
          {leading}
          <Text style={[styles.text, isChosen && styles.chosenText]}>{text}</Text>
        </>
      )}
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  value: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    minWidth: '50%',
    maxWidth: '100%',
    minHeight: 40,
    paddingVertical: 10,
    paddingRight: 10,
  },
  disabled: { opacity: 0.42 },
  text: {
    flexShrink: 1,
    minWidth: 0,
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: 14.5,
    lineHeight: 20,
  },
  chosenText: { color: colors.foreground, fontFamily: fontFamily.semibold },
}));
