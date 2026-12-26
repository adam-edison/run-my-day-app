import { useContext } from 'react';
import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import { ChosenMenuItemContext } from '../chosen-menu-item.context';
import type { MenuItemProps } from '../layout.domain';
import { ChosenMark } from './ChosenMark.component';

export function MenuItem({
  label,
  spokenLabel,
  leading,
  trailing,
  isBusy,
  isDisabled,
  isChosen,
  isSwitchedOn,
  isOption = false,
  onPress,
}: MenuItemProps) {
  const styles = useStyles();
  const chosenItemRef = useContext(ChosenMenuItemContext);

  return (
    <Pressable
      ref={isChosen ? chosenItemRef : undefined}
      role={toRole(isSwitchedOn)}
      aria-label={spokenLabel ?? label}
      aria-checked={isSwitchedOn}
      aria-busy={isBusy}
      disabled={isBusy || isDisabled}
      style={[
        styles.item,
        isOption && styles.option,
        isChosen && styles.chosenItem,
        isDisabled && styles.disabled,
      ]}
      onPress={onPress}
    >
      {leading}
      <Text style={[styles.label, isChosen && styles.chosenLabel]}>{label}</Text>
      {trailing}
      <ChosenMark isShown={isOption && isChosen} />
    </Pressable>
  );
}

function toRole(isSwitchedOn: boolean | undefined) {
  return isSwitchedOn === undefined ? 'menuitem' : ('menuitemcheckbox' as 'menuitem');
}

const useStyles = themedStyles(colors => ({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minHeight: 46,
    paddingHorizontal: 15,
    paddingVertical: 5,
  },
  option: { minHeight: 40 },
  chosenItem: { backgroundColor: colors.stripe },
  disabled: { opacity: 0.42 },
  label: {
    flexGrow: 1,
    flexShrink: 1,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.body,
  },
  chosenLabel: { fontFamily: fontFamily.semibold },
}));
