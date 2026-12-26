import { StyleSheet, View } from 'react-native';

import { Sheet } from '../../layout/components/Sheet.component';
import type { QuerySheetsProps } from '../list-query.domain';
import { FilterBuilder } from './FilterBuilder.component';
import { SortList } from './SortList.component';

export function QuerySheets<Property extends string, SortProperty extends string>({
  openSheet,
  filterBuilderProps,
  sortListProps,
  sortDialog,
  onClose,
}: QuerySheetsProps<Property, SortProperty>) {
  return (
    <>
      <Sheet title="Filter" isOpen={openSheet === 'filter'} onClose={onClose}>
        <View style={styles.contents}>
          <FilterBuilder {...filterBuilderProps} />
        </View>
      </Sheet>
      <Sheet title="Sort" isOpen={openSheet === 'sort'} onClose={onClose}>
        <View style={styles.contents}>
          <SortList {...sortListProps} />
        </View>
        {sortDialog}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  contents: { paddingHorizontal: 15, paddingBottom: 6 },
});
