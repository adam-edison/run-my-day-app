import { toLimitText } from '@run-my-day/core/task-view';
import Check from 'lucide-react-native/icons/check';
import Timer from 'lucide-react-native/icons/timer';

import { SwitchMark } from '../../form/components/SwitchMark.component';
import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { QueryCount } from '../../list-query/components/QueryCount.component';
import { QueryMenu } from '../../list-query/components/QueryMenu.component';
import type { TaskListMenuProps } from '../task-view.domain';

export function TaskListMenu({
  viewLimitProps,
  areDoneAndCanceledShown,
  onShowDoneAndCanceled,
  ...queryProps
}: TaskListMenuProps) {
  const { limit, isOffered, onOpen } = viewLimitProps;
  const limitText = limit === null ? '' : toLimitText(limit);

  return (
    <QueryMenu
      {...queryProps}
      renderOtherItems={close => (
        <>
          {isOffered && (
            <MenuItem
              label="Limit"
              spokenLabel={limitText === '' ? 'Limit' : `Limit, ${limitText}`}
              leading={<MenuIcon icon={Timer} />}
              trailing={<QueryCount count={limitText} />}
              onPress={() => {
                close();
                onOpen();
              }}
            />
          )}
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
    />
  );
}
