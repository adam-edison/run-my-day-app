import Repeat from 'lucide-react-native/icons/repeat';

import { ChoiceMenu } from '../../form/components/ChoiceMenu.component';
import { MenuField } from '../../layout/components/MenuField.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { DetailIcon } from '../../task/components/DetailIcon.component';
import type { BlockRepeatRowProps } from '../block.domain';

const repeatLabels = {
  once: 'Plays its list once',
  repeating: 'Repeats its list until it ends',
};

const choices = [
  { value: 'once', label: repeatLabels.once },
  { value: 'repeating', label: repeatLabels.repeating },
];

export function BlockRepeatRow({ isRepeating, canEdit, onChangeRepeat }: BlockRepeatRowProps) {
  const menu = useMenuAnchor();
  const value = isRepeating ? 'repeating' : 'once';

  return (
    <MenuField
      label="Repeat"
      valueLabel={repeatLabels[value]}
      leading={<DetailIcon icon={Repeat} />}
      isEmpty={!isRepeating}
      canChoose={canEdit}
      isOpen={menu.isOpen}
      onOpen={menu.open}
    >
      <ChoiceMenu
        label="Repeat"
        menu={menu}
        choices={choices}
        selectedValue={value}
        onChoose={chosen => onChangeRepeat(chosen === 'repeating')}
      />
    </MenuField>
  );
}
