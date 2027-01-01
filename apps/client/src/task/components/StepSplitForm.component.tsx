import { toLimitSeconds } from '@run-my-day/core/task-view';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useKeptDigits } from '../hooks/use-kept-digits.hook';
import { useStepParts } from '../hooks/use-step-parts.hook';
import type { StepSplitFormProps } from '../step-split.domain';
import { toPartsTotalText, toSplitText } from '../step-split.messages';
import { StepEstimateDialog } from './StepEstimateDialog.component';
import { StepPartCount } from './StepPartCount.component';
import { StepPartRow } from './StepPartRow.component';

export function StepSplitForm(props: StepSplitFormProps) {
  const { step, limit } = props;
  const { parts, nameErrors, splitError, changeCount, changePart, split } = useStepParts(props);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const keepDigits = useKeptDigits(() => setOpenIndex(null));
  const keptDigits = keepDigits(`${parts.length}-${openIndex}`);
  const mostSeconds = limit?.unit === 'minutes' ? toLimitSeconds(limit) : Infinity;

  return (
    <View role="form" aria-label="Split step" style={styles.form}>
      <StepPartCount
        count={parts.length}
        highestCount={step.estimateSeconds}
        onChange={changeCount}
      />
      {parts.map((part, index) => (
        <StepPartRow
          key={index}
          part={part}
          place={index + 1}
          error={nameErrors[index] ?? null}
          isTooLong={part.estimateSeconds > mostSeconds}
          onRename={title => changePart(index, { title })}
          onOpenLength={() => setOpenIndex(index)}
        />
      ))}
      <ThemedText variant="muted" style={styles.total}>
        {toPartsTotalText(step, parts)}
      </ThemedText>
      <FormErrorMessage message={splitError} />
      <Button title={toSplitText(parts.length)} variant="primary" onPress={split} />
      {openIndex !== null && (
        <StepEstimateDialog
          {...keptDigits}
          stepTitle={parts[openIndex]?.title ?? ''}
          onChoose={estimateSeconds => {
            changePart(openIndex, { estimateSeconds });
            keptDigits.onClose();
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.sm, paddingHorizontal: cardPadding, paddingBottom: spacing.md },
  total: { paddingVertical: 2, fontSize: 13.5 },
});
