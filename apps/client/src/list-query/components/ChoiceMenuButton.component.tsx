import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, Text } from 'react-native';

import { Menu } from '../../layout/components/Menu.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { ChoiceMenuButtonProps } from '../list-query.domain';

export function ChoiceMenuButton<Value extends string>({
  label,
  value,
  choices,
  onChoose,
}: ChoiceMenuButtonProps<Value>) {
  const styles = useStyles();
  const colors = useThemeColors();
  const menu = useMenuAnchor();
  const chosen = choices.find(choice => choice.value === value);
  const valueLabel = chosen?.label ?? 'Choose';
  const spokenValue = chosen?.spokenLabel ?? valueLabel;

  return (
    <>
      <Pressable
        role="button"
        aria-label={`${label}, ${spokenValue}`}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        style={styles.button}
        onPress={menu.open}
      >
        <Text style={styles.text} numberOfLines={1}>
          {valueLabel}
        </Text>
        <ChevronDown
          size={15}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </Pressable>
      <Menu
        label={label}
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={null}
        onClose={menu.close}
      >
        {choices.map(choice => (
          <MenuItem
            key={choice.value}
            label={choice.label}
            spokenLabel={choice.spokenLabel}
            isChosen={choice.value === value}
            onPress={() => {
              menu.close();
              onChoose(choice.value);
            }}
          />
        ))}
      </Menu>
    </>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    flexShrink: 1,
    minWidth: 0,
    height: 36,
    maxWidth: '100%',
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  text: {
    flexShrink: 1,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
  },
}));
