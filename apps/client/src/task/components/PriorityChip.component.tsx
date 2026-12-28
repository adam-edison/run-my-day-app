import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import type { PriorityChipProps } from '../quick-add.domain';
import { PRIORITY_MENU_LABELS, PRIORITY_SHORT_LABELS } from '../task.messages';
import { PriorityChoiceMenu } from './PriorityChoiceMenu.component';
import { PriorityFlag } from './PriorityFlag.component';
import { QuickAddChip } from './QuickAddChip.component';

export function PriorityChip({ priority, canChoose, onChangePriority }: PriorityChipProps) {
  const menu = useMenuAnchor();

  return (
    <>
      <QuickAddChip
        label="Priority"
        leading={<PriorityFlag priority={priority} size={17} />}
        text={PRIORITY_SHORT_LABELS[priority]}
        spokenText={priority === 'none' ? 'Priority' : PRIORITY_MENU_LABELS[priority]}
        isChosen={priority !== 'none'}
        isMenuOpen={menu.isOpen}
        canChoose={canChoose}
        onPress={menu.open}
      />
      <PriorityChoiceMenu
        priority={priority}
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        onClose={menu.close}
        onChangePriority={onChangePriority}
      />
    </>
  );
}
