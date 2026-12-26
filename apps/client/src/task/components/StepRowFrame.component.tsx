import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { useHighlightedStep } from '../context/highlighted-step.context';
import { useScrollIntoView } from '../hooks/use-scroll-into-view.hook';
import { guideWidth, stepRowHeight, type StepRowFrameProps } from '../step-list-row.domain';
import { StepRowLead } from './StepRowLead.component';
import { StepRowPressArea } from './StepRowPressArea.component';

export function StepRowFrame({ row, isInGroup, actions, children, ...lead }: StepRowFrameProps) {
  const styles = useStyles();
  const { key, isStriped, type } = row;
  const { list, isDone } = lead;
  const isHighlighted = useHighlightedStep() === key;
  const rowRef = useScrollIntoView(isHighlighted || list.newKey === key);
  const isOpen = list.mode === 'editing' && list.openKey === key && !isDone;

  return (
    <View
      ref={rowRef}
      role={type === 'step' ? 'listitem' : undefined}
      aria-current={isHighlighted ? 'step' : undefined}
      style={[styles.row, isStriped && styles.stripedRow, isOpen && styles.openRow]}
    >
      <View style={styles.line}>
        <StepRowPressArea {...lead} rowKey={key} isOpen={isOpen} />
        <StepRowLead {...lead} rowKey={key} />
        {isInGroup && <View style={styles.guide} />}
        {children}
      </View>
      {isOpen && <View style={styles.actions}>{actions}</View>}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: { borderBottomWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  stripedRow: { backgroundColor: colors.stripe },
  openRow: { backgroundColor: colors.now },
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
  actions: {
    flexDirection: 'row',
    height: stepRowHeight - 2,
    paddingLeft: 6,
    paddingRight: 3,
    paddingBottom: 4,
  },
}));
