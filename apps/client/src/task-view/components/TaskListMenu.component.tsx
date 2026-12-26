import ArrowUpDown from 'lucide-react-native/icons/arrow-up-down';
import Check from 'lucide-react-native/icons/check';
import EllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical';
import ListFilter from 'lucide-react-native/icons/list-filter';

import { IconButton } from '../../form/components/IconButton.component';
import { SwitchMark } from '../../form/components/SwitchMark.component';
import { Menu } from '../../layout/components/Menu.component';
import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { toFilterCountLabel, toSortCountLabel } from '../../list-query/list-query.messages';
import type { TaskListMenuProps } from '../task-view.domain';
import { MenuCount } from './MenuCount.component';

export function TaskListMenu({
  conditionCount,
  sortCount,
  areDoneAndCanceledShown,
  onShowDoneAndCanceled,
  onOpenSheet,
}: TaskListMenuProps) {
  const menu = useMenuAnchor();

  return (
    <>
      <IconButton
        label="More"
        icon={EllipsisVertical}
        isInBar
        menuState={menu.isOpen ? 'open' : 'closed'}
        onPress={menu.open}
      />
      <Menu
        label="More"
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={null}
        onClose={menu.close}
      >
        <MenuItem
          label="Filter"
          spokenLabel={toFilterCountLabel(conditionCount)}
          leading={<MenuIcon icon={ListFilter} />}
          trailing={<MenuCount count={conditionCount} />}
          onPress={() => {
            menu.close();
            onOpenSheet('filter');
          }}
        />
        <MenuItem
          label="Sort"
          spokenLabel={toSortCountLabel(sortCount)}
          leading={<MenuIcon icon={ArrowUpDown} />}
          trailing={<MenuCount count={sortCount} />}
          onPress={() => {
            menu.close();
            onOpenSheet('sort');
          }}
        />
        {areDoneAndCanceledShown !== null && (
          <MenuItem
            label="Show Done and Canceled tasks"
            leading={<MenuIcon icon={Check} />}
            trailing={<SwitchMark isOn={areDoneAndCanceledShown} />}
            isSwitchedOn={areDoneAndCanceledShown}
            onPress={() => onShowDoneAndCanceled(!areDoneAndCanceledShown)}
          />
        )}
      </Menu>
    </>
  );
}
