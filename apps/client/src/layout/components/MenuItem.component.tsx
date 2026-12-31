import { useContext } from 'react';
import { Pressable } from 'react-native';

import { toPressStartProps } from '../../form/press-start.helpers';
import { themedStyles } from '../../theme/themed-styles.hook';
import { ChosenMenuItemContext } from '../chosen-menu-item.context';
import type { MenuItemProps } from '../menu-item.domain';
import { ChosenMark } from './ChosenMark.component';
import { MenuItemText } from './MenuItemText.component';

export function MenuItem({
  label,
  explanation,
  spokenLabel,
  leading,
  trailing,
  isBusy,
  isDisabled,
  isChosen,
  isSwitchedOn,
  isOption = false,
  onPressStart,
  onPress,
}: MenuItemProps) {
  const styles = useStyles();
  const chosenItemRef = useContext(ChosenMenuItemContext);

  return (
    <Pressable
      ref={isChosen ? chosenItemRef : undefined}
      role={toRole(isSwitchedOn)}
      aria-label={spokenLabel ?? toSpokenText(label, explanation)}
      aria-checked={isSwitchedOn}
      aria-busy={isBusy}
      disabled={isBusy || isDisabled}
      style={[
        styles.item,
        isOption && styles.option,
        isChosen && styles.chosenItem,
        isDisabled && styles.disabled,
      ]}
      {...toPressStartProps(onPressStart)}
      onPress={onPress}
    >
      {leading}
      <MenuItemText label={label} explanation={explanation} isChosen={isChosen} />
      {trailing}
      <ChosenMark isShown={isOption && isChosen} />
    </Pressable>
  );
}

function toSpokenText(label: string, explanation: string | undefined): string {
  return explanation === undefined ? label : `${label}, ${explanation}`;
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
}));
