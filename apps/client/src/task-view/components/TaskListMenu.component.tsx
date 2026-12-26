import Check from 'lucide-react-native/icons/check';

import { SwitchMark } from '../../form/components/SwitchMark.component';
import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { QueryMenu } from '../../list-query/components/QueryMenu.component';
import type { TaskListMenuProps } from '../task-view.domain';

export function TaskListMenu({
  areDoneAndCanceledShown,
  onShowDoneAndCanceled,
  ...queryProps
}: TaskListMenuProps) {
  return (
    <QueryMenu
      {...queryProps}
      renderOtherItems={() =>
        areDoneAndCanceledShown !== null && (
          <MenuItem
            label="Show Done and Canceled tasks"
            leading={<MenuIcon icon={Check} />}
            trailing={<SwitchMark isOn={areDoneAndCanceledShown} />}
            isSwitchedOn={areDoneAndCanceledShown}
            onPress={() => onShowDoneAndCanceled(!areDoneAndCanceledShown)}
          />
        )
      }
    />
  );
}
