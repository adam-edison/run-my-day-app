import { Menu } from '../../layout/components/Menu.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import type { ChoiceMenuProps } from '../form.domain';
import { useChoiceAfterClose } from '../hooks/use-choice-after-close.hook';

export function ChoiceMenu({
  label,
  menu,
  choices,
  selectedValue,
  isChosenAfterClose = false,
  onChoose,
}: ChoiceMenuProps) {
  const choice = useChoiceAfterClose(onChoose, isChosenAfterClose);

  return (
    <Menu
      label={label}
      isOpen={menu.isOpen}
      anchor={menu.anchor}
      footer={null}
      onDismiss={choice.applyChoice}
      onClose={menu.close}
    >
      {choices.map(({ value, label: text, explanation, isDisabled }) => (
        <MenuItem
          key={value}
          label={text}
          explanation={explanation}
          isChosen={value === selectedValue}
          isDisabled={isDisabled}
          isOption
          onPress={() => {
            menu.close();
            choice.choose(value);
          }}
        />
      ))}
    </Menu>
  );
}
