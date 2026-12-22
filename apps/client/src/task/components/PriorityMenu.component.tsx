import { MenuField } from '../../layout/components/MenuField.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import type { PriorityMenuProps } from '../priority.domain';
import { PRIORITY_MENU_LABELS } from '../task.messages';
import { PriorityChoiceMenu } from './PriorityChoiceMenu.component';
import { PriorityFlag } from './PriorityFlag.component';

export function PriorityMenu({ priority, canEdit, onChangePriority }: PriorityMenuProps) {
  const menu = useMenuAnchor();

  return (
    <MenuField
      label="Priority"
      valueLabel={PRIORITY_MENU_LABELS[priority]}
      leading={<PriorityFlag priority={priority} />}
      isEmpty={priority === 'none'}
      canChoose={canEdit}
      isOpen={menu.isOpen}
      onOpen={menu.open}
    >
      <PriorityChoiceMenu
        priority={priority}
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        onClose={menu.close}
        onChangePriority={onChangePriority}
      />
    </MenuField>
  );
}
