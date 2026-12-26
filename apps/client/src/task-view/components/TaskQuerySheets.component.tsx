import { StyleSheet, View } from 'react-native';

import { Sheet } from '../../layout/components/Sheet.component';
import { FilterBuilder } from '../../list-query/components/FilterBuilder.component';
import { SortList } from '../../list-query/components/SortList.component';
import type { TaskQuerySheetsProps } from '../task-view.domain';
import { OrderQuestion } from './OrderQuestion.component';

export function TaskQuerySheets({
  openSheet,
  filterBuilderProps,
  sortListProps,
  orderQuestionProps,
  onClose,
}: TaskQuerySheetsProps) {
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
        <OrderQuestion {...orderQuestionProps} />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  contents: { paddingHorizontal: 15, paddingBottom: 6 },
});
