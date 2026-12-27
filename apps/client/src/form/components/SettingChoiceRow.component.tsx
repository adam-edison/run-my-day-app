import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import type { SettingChoiceRowProps } from '../form.domain';
import { ChoiceMenu } from './ChoiceMenu.component';
import { SettingValueButton } from './SettingValueButton.component';

export function SettingChoiceRow({
  icon,
  label,
  valueText,
  isDisabled = false,
  ...menuProps
}: SettingChoiceRowProps) {
  const menu = useMenuAnchor();

  return (
    <>
      <SettingValueButton
        icon={icon}
        label={label}
        valueText={valueText}
        popup="menu"
        isOpen={menu.isOpen}
        isDisabled={isDisabled}
        onPress={menu.open}
      />
      <ChoiceMenu {...menuProps} label={label} menu={menu} />
    </>
  );
}
