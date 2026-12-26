import ArrowUpDown from 'lucide-react-native/icons/arrow-up-down';
import ListFilter from 'lucide-react-native/icons/list-filter';

import { MoreMenu } from '../../form/components/MoreMenu.component';
import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import type { QueryMenuProps } from '../list-query.domain';
import { toFilterCountLabel, toSortCountLabel } from '../list-query.messages';
import { QueryCount } from './QueryCount.component';

export function QueryMenu({
  buttonRef,
  conditionCount,
  sortCount,
  renderOtherItems,
  onOpenSheet,
}: QueryMenuProps) {
  return (
    <MoreMenu
      buttonRef={buttonRef}
      renderItems={closeMenu => (
        <>
          <MenuItem
            label="Filter"
            spokenLabel={toFilterCountLabel(conditionCount)}
            leading={<MenuIcon icon={ListFilter} />}
            trailing={<QueryCount count={conditionCount} />}
            onPress={() => {
              closeMenu();
              onOpenSheet('filter');
            }}
          />
          <MenuItem
            label="Sort"
            spokenLabel={toSortCountLabel(sortCount)}
            leading={<MenuIcon icon={ArrowUpDown} />}
            trailing={<QueryCount count={sortCount} />}
            onPress={() => {
              closeMenu();
              onOpenSheet('sort');
            }}
          />
          {renderOtherItems(closeMenu)}
        </>
      )}
    />
  );
}
