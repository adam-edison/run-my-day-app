import { useState } from 'react';
import { View } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { SegmentedChoice } from '../../form/components/SegmentedChoice.component';
import { isWholeNumberBetween } from '../../form/whole-number.helpers';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { LimitChoice, ViewLimitFieldProps } from '../block.domain';
import { LIMIT_ERROR, toLimitUnitText } from '../block.messages';

const defaultCount = 3;

const choices: { value: LimitChoice; label: string }[] = [
  { value: 'none', label: 'No limit' },
  { value: 'tasks', label: 'Tasks' },
  { value: 'steps', label: 'Steps' },
  { value: 'minutes', label: 'Minutes' },
];

export function ViewLimitField({ limit, onChange }: ViewLimitFieldProps) {
  const styles = useStyles();
  const [refusedText, setRefusedText] = useState<string | null>(null);

  return (
    <View style={styles.field}>
      <ThemedText variant="label">Stop after</ThemedText>
      <SegmentedChoice
        label="Stop after"
        choices={choices}
        selectedValue={limit?.unit ?? 'none'}
        onChoose={unit => {
          setRefusedText(null);
          onChange(unit === 'none' ? null : { unit, count: limit?.count ?? defaultCount });
        }}
      />
      {limit !== null && (
        <View style={styles.row}>
          <View style={styles.count}>
            <FormField
              label="Limit"
              isLabelShown={false}
              value={refusedText ?? String(limit.count)}
              errorMessage={refusedText === null ? null : LIMIT_ERROR}
              keyboardType="number-pad"
              valueStyle={styles.number}
              onChangeText={text => {
                const isAccepted = isWholeNumberBetween(text, 1, Number.MAX_SAFE_INTEGER);
                setRefusedText(isAccepted ? null : text);

                if (isAccepted) {
                  onChange({ unit: limit.unit, count: Number(text) });
                }
              }}
            />
          </View>
          <ThemedText variant="muted" style={styles.unit}>
            {toLimitUnitText(limit)}
          </ThemedText>
        </View>
      )}
    </View>
  );
}

const useStyles = themedStyles((_colors, sizes) => ({
  field: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 2 },
  count: { flexShrink: 1, minWidth: 90 },
  number: { width: 90, textAlign: 'center' },
  unit: { fontSize: 15, lineHeight: sizes.inputHeight },
}));
