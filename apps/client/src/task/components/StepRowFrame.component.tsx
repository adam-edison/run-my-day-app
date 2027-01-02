import { StyleSheet, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { useHighlightedStep } from '../context/highlighted-step.context';
import { useScrollIntoView } from '../hooks/use-scroll-into-view.hook';
import { guideWidth, stepRowHeight, type StepRowFrameProps } from '../step-list-row.domain';
import { toRowLook } from '../step-row-look.helpers';
import { LandingLine } from './LandingLine.component';
import { StepRowLead } from './StepRowLead.component';
import { StepRowPressArea } from './StepRowPressArea.component';

export function StepRowFrame({ row, children, ...lead }: StepRowFrameProps) {
  const styles = useStyles();
  const { key, isStriped, type } = row;
  const { list } = lead;
  const isHighlighted = useHighlightedStep() === key;
  const isFresh = list.freshKey === key;
  const rowRef = useScrollIntoView(isFresh);
  const { isHeld, isTarget, level, landingLevel } = toRowLook(row, list);

  return (
    <View
      ref={rowRef}
      role={type === 'step' ? 'listitem' : undefined}
      aria-current={isHighlighted ? 'step' : undefined}
      style={[
        styles.row,
        isStriped && styles.stripedRow,
        isFresh && styles.freshRow,
        isHeld && styles.heldRow,
      ]}
    >
      <View style={styles.line}>
        <StepRowPressArea {...lead} rowKey={key} />
        <StepRowLead {...lead} rowKey={key} />
        {Array.from({ length: level }, (_, guide) => (
          <View key={guide} style={styles.guide} />
        ))}
        {children}
      </View>
      {landingLevel !== null && <LandingLine level={landingLevel} />}
      {(isFresh || isTarget) && (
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
  heldRow: { backgroundColor: colors.now, boxShadow: colors.raisedShadow },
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
