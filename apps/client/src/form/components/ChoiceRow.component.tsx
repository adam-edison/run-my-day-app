import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import type { ChoiceRowProps } from '../form.domain';
import { ChoiceMenu } from './ChoiceMenu.component';
import { ChoiceRowButton } from './ChoiceRowButton.component';

export function ChoiceRow({
  label,
  valueText,
  buttonRef,
  isDisabled,
  ...menuProps
}: ChoiceRowProps) {
  const menu = useMenuAnchor();

  return (
    <>
      <ChoiceRowButton
        label={label}
        valueText={valueText}
        popup="menu"
        isOpen={menu.isOpen}
        isDisabled={isDisabled}
        buttonRef={buttonRef}
        onPress={menu.open}
      />
      <ChoiceMenu {...menuProps} label={label} menu={menu} />
    </>
  );
}
