import ArrowUpDown from 'lucide-react-native/icons/arrow-up-down';
import Check from 'lucide-react-native/icons/check';
import ListFilter from 'lucide-react-native/icons/list-filter';

import { MoreMenu } from '../../form/components/MoreMenu.component';
import { SwitchMark } from '../../form/components/SwitchMark.component';
import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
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
  return (
    <MoreMenu>
      {close => (
        <>
          <MenuItem
            label="Filter"
            spokenLabel={toFilterCountLabel(conditionCount)}
            leading={<MenuIcon icon={ListFilter} />}
            trailing={<MenuCount count={conditionCount} />}
            onPress={() => {
              close();
              onOpenSheet('filter');
            }}
          />
          <MenuItem
            label="Sort"
            spokenLabel={toSortCountLabel(sortCount)}
            leading={<MenuIcon icon={ArrowUpDown} />}
            trailing={<MenuCount count={sortCount} />}
            onPress={() => {
              close();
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
        </>
      )}
    </MoreMenu>
  );
}
