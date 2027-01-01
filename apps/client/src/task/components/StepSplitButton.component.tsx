import { fewestStepParts } from '@run-my-day/core/task-editor';
import Scissors from 'lucide-react-native/icons/scissors';
import { useContext, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { cardPadding } from '../../layout/layout.domain';
import { ViewLimitContext } from '../../navigation/view-limit.context';
import type { SplitStep, StepSplitButtonProps } from '../step-split.domain';
import { StepSplitSheet } from './StepSplitSheet.component';

export function StepSplitButton({ step, stepActions, onOpenTask }: StepSplitButtonProps) {
  const { limit } = useContext(ViewLimitContext);
  const [openStep, setOpenStep] = useState<SplitStep | null>(null);
  const { key, title, estimateSeconds } = step;

  return (
    <View style={styles.space}>
      <Button
        title="Split"
        icon={Scissors}
        disabled={title.trim() === '' || estimateSeconds < fewestStepParts}
        onPress={() => setOpenStep({ key, title, estimateSeconds })}
      />
      <StepSplitSheet
        step={openStep}
        limit={limit}
        onSplit={parts => {
          const errors = stepActions.splitStep(key, parts);

          if (errors.length === 0) {
            setOpenStep(null);
            onOpenTask();
          }

          return errors;
        }}
        onClose={() => setOpenStep(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  space: { paddingHorizontal: cardPadding, paddingBottom: cardPadding },
});
