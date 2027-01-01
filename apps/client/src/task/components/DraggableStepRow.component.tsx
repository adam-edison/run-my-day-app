import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useDraggableRowStyle } from '../hooks/use-draggable-row-style.hook';
import { groupEndHeights, type DraggableStepRowProps } from '../step-list-row.domain';
import { StepListRowView } from './StepListRowView.component';

export function DraggableStepRow({ row, list, motion, isHidden }: DraggableStepRowProps) {
  const { dragged } = list;
  const isHeld = dragged?.key === row.key;
  const motionStyle = useDraggableRowStyle({ ...motion, isHeld });
  const hasSpaceBelow = dragged !== null && !isHeld && row.type === 'group' && !row.isOpen;

  if (isHidden) {
    return <View style={styles.hiddenRow} />;
  }

  return (
    <Animated.View style={[hasSpaceBelow && styles.spaceBelow, motionStyle]}>
      <StepListRowView row={row} list={list} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hiddenRow: { height: 0 },
  spaceBelow: { paddingBottom: groupEndHeights.dragging },
});
