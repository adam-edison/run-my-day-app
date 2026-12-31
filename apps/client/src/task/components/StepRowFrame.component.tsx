import { StyleSheet, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { useHighlightedStep } from '../context/highlighted-step.context';
import { useScrollIntoView } from '../hooks/use-scroll-into-view.hook';
import { guideWidth, stepRowHeight, type StepRowFrameProps } from '../step-list-row.domain';
import { StepRowLead } from './StepRowLead.component';
import { StepRowPressArea } from './StepRowPressArea.component';

export function StepRowFrame({ row, children, ...lead }: StepRowFrameProps) {
  const styles = useStyles();
  const { key, isStriped, type, outerGroupKeys } = row;
  const { list } = lead;
  const isHighlighted = useHighlightedStep() === key;
  const isFresh = list.freshKey === key;
  const rowRef = useScrollIntoView(isFresh);
  const isOutlined = isFresh || list.dropGroupKey === key;

  return (
    <View
      ref={rowRef}
      role={type === 'step' ? 'listitem' : undefined}
      aria-current={isHighlighted ? 'step' : undefined}
      style={[styles.row, isStriped && styles.stripedRow, isFresh && styles.freshRow]}
    >
      <View style={styles.line}>
        <StepRowPressArea {...lead} rowKey={key} />
        <StepRowLead {...lead} rowKey={key} />
        {outerGroupKeys.map(groupKey => (
          <View key={groupKey} style={styles.guide} />
        ))}
        {children}
      </View>
      {isOutlined && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.outline]} />
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: { borderBottomWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  outline: { borderWidth: 2, borderColor: colors.primary },
  stripedRow: { backgroundColor: colors.stripe },
  freshRow: { backgroundColor: colors.now },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: stepRowHeight - 1,
    paddingRight: 12,
  },
  guide: {
    alignSelf: 'stretch',
    width: guideWidth,
    marginHorizontal: 5,
    backgroundColor: colors.border,
  },
}));
