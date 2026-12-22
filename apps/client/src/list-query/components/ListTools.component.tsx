import ArrowUpDown from 'lucide-react-native/icons/arrow-up-down';
import ListFilter from 'lucide-react-native/icons/list-filter';
import { useState } from 'react';
import { View } from 'react-native';

import { SearchField } from '../../form/components/SearchField.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { ListToolsProps } from '../list-query.domain';
import { toFilterCountLabel, toSortCountLabel } from '../list-query.messages';
import { FilterBuilder } from './FilterBuilder.component';
import { PanelToggle } from './PanelToggle.component';
import { SortList } from './SortList.component';

export function ListTools<Property extends string, SortProperty extends string>({
  searchLabel,
  search,
  onSearch,
  conditionCount,
  filterBuilderProps,
  sortListProps,
}: ListToolsProps<Property, SortProperty>) {
  const styles = useStyles();
  const colors = useThemeColors();
  const [openPanel, setOpenPanel] = useState<'filter' | 'sort' | null>(null);
  const sortCount = sortListProps.sorts.length;
  const iconProps = { size: 16, color: colors.foreground, strokeWidth: iconStrokeWidth };

  return (
    <>
      <View style={styles.toolbar}>
        <SearchField
          label={searchLabel}
          value={search}
          style={styles.search}
          onChangeText={onSearch}
        />
        <PanelToggle
          label="Filter"
          accessibleLabel={toFilterCountLabel(conditionCount)}
          icon={<ListFilter {...iconProps} aria-hidden />}
          count={conditionCount}
          isOpen={openPanel === 'filter'}
          onToggle={() => setOpenPanel(openPanel === 'filter' ? null : 'filter')}
        />
        <PanelToggle
          label="Sort"
          accessibleLabel={toSortCountLabel(sortCount)}
          icon={<ArrowUpDown {...iconProps} aria-hidden />}
          count={sortCount}
          isOpen={openPanel === 'sort'}
          onToggle={() => setOpenPanel(openPanel === 'sort' ? null : 'sort')}
        />
      </View>
      {openPanel === 'filter' && <FilterBuilder {...filterBuilderProps} />}
      {openPanel === 'sort' && <SortList {...sortListProps} />}
    </>
  );
}

const useStyles = themedStyles(() => ({
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  search: { flex: 1, minWidth: 0 },
}));
