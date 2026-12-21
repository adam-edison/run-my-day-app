import { StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import type { StepListRowViewProps } from '../step-list-row.domain';
import { StepGroupFrame } from './StepGroupFrame.component';
import { StepGroupRow } from './StepGroupRow.component';
import { StepListItemRow } from './StepListItemRow.component';

export function StepListRowView({ row, list }: StepListRowViewProps) {
  if (row.type === 'step') {
    const item = <StepListItemRow row={row} list={list} />;
    return row.groupKey === null ? (
      <View style={styles.spaced}>{item}</View>
    ) : (
      <StepGroupFrame part="middle" isSelected={list.selectedKeys.includes(row.groupKey)}>
        {item}
      </StepGroupFrame>
    );
  }

  if (row.type === 'groupEnd') {
    return (
      <View style={styles.spaced}>
        <StepGroupFrame part="bottom" isSelected={list.selectedKeys.includes(row.groupKey)} />
      </View>
    );
  }

  return (
    <View style={!row.isOpen && styles.spaced}>
      <StepGroupFrame
        part={row.isOpen ? 'top' : 'whole'}
        isSelected={list.selectedKeys.includes(row.key)}
      >
        <StepGroupRow row={row} list={list} />
      </StepGroupFrame>
    </View>
  );
}

const styles = StyleSheet.create({
  spaced: { paddingBottom: spacing.sm },
});
