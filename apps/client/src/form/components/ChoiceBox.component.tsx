import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable } from 'react-native';

import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { ChoiceBoxProps } from '../form.domain';
import { ChoiceMenu } from './ChoiceMenu.component';

export function ChoiceBox({ label, valueText, isDisabled, ...menuProps }: ChoiceBoxProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const menu = useMenuAnchor();

  return (
    <>
      <Pressable
        role="button"
        aria-label={`${label}, ${valueText}`}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        disabled={isDisabled}
        style={[styles.box, isDisabled && styles.disabled]}
        onPress={menu.open}
      >
        <ThemedText style={styles.text}>{valueText}</ThemedText>
        <ChevronDown
          size={14}
          color={colors.foreground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </Pressable>
      <ChoiceMenu {...menuProps} label={label} menu={menu} />
    </>
  );
}

const useStyles = themedStyles(colors => ({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 40,
    paddingLeft: 9,
    paddingRight: 6,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  disabled: { opacity: 0.42 },
  text: { fontFamily: fontFamily.medium, fontSize: 13.5 },
}));
