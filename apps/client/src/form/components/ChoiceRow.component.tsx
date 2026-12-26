import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, View } from 'react-native';

import { OptionRow } from '../../layout/components/OptionRow.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import type { ChoiceRowProps } from '../form.domain';
import { ChoiceMenu } from './ChoiceMenu.component';

export function ChoiceRow({
  label,
  info,
  valueText,
  buttonRef,
  isDisabled,
  ...menuProps
}: ChoiceRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const menu = useMenuAnchor();

  return (
    <>
      <Pressable
        ref={buttonRef}
        role="button"
        aria-label={`${label}, ${valueText}`}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        disabled={isDisabled}
        style={isDisabled && styles.disabled}
        onPress={menu.open}
      >
        <OptionRow label={label} info={info}>
          <View style={styles.value}>
            <ThemedText numberOfLines={1} style={styles.text}>
              {valueText}
            </ThemedText>
            <ChevronDown
              size={15}
              color={colors.mutedForeground}
              strokeWidth={iconStrokeWidth}
              style={styles.arrow}
              aria-hidden
            />
          </View>
        </OptionRow>
      </Pressable>
      <ChoiceMenu {...menuProps} label={label} menu={menu} />
    </>
  );
}

const useStyles = themedStyles(() => ({
  disabled: { opacity: 0.42 },
  value: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0, maxWidth: 230 },
  text: { flexShrink: 1, fontSize: fontSize.button },
  arrow: { flexShrink: 0 },
}));
