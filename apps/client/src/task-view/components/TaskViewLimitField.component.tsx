import { toLimitUnitText } from '@run-my-day/core/task-view';
import { useState } from 'react';
import { View } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { TaskViewLimitFieldProps } from '../task-view.domain';
import { LIMIT_PROBLEM_MESSAGE } from '../task-view.messages';

const MOST_DIGITS = 4;

export function TaskViewLimitField({ limit, onChange }: TaskViewLimitFieldProps) {
  const styles = useStyles();
  const [text, setText] = useState(`${limit.count}`);
  const typedCount = toTypedCount(text);
  const isTextCurrent = typedCount === null || typedCount === limit.count;

  return (
    <View style={styles.row}>
      <FormField
        label="Limit"
        isLabelShown={false}
        value={isTextCurrent ? text : `${limit.count}`}
        errorMessage={isTextCurrent && typedCount === null ? LIMIT_PROBLEM_MESSAGE : null}
        keyboardType="number-pad"
        maxLength={MOST_DIGITS}
        valueStyle={styles.number}
        onChangeText={nextText => {
          setText(nextText);
          const count = toTypedCount(nextText);

          if (count !== null) {
            onChange({ ...limit, count });
          }
        }}
      />
      <ThemedText variant="muted" style={styles.unit}>
        {toLimitUnitText(limit)}
      </ThemedText>
    </View>
  );
}

function toTypedCount(text: string): number | null {
  const count = Number(text);
  return /^\d+$/.test(text) && count > 0 ? count : null;
}

const numberWidth = 90;
const unitGap = 8;

const useStyles = themedStyles((_colors, sizes) => ({
  row: { marginTop: 10 },
  number: { width: numberWidth, textAlign: 'center' },
  unit: {
    position: 'absolute',
    left: numberWidth + unitGap,
    fontSize: 15,
    lineHeight: sizes.inputHeight,
  },
}));
