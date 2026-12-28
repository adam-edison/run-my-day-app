import { toNumberRange } from '@run-my-day/core/list-query';
import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import type { FilterValueFieldProps } from '../list-query.domain';
import { toNumberScale } from '../list-query.messages';
import { FilterNumberInput } from './FilterNumberInput.component';

export function FilterNumberRange<Property extends string>({
  condition,
  fields,
  onChange,
}: FilterValueFieldProps<Property>) {
  const styles = useStyles();
  const scale = toNumberScale(fields, condition.property);
  const unit = scale === 1 ? '' : ' minutes';
  const range = toNumberRange(condition.value);

  return (
    <View style={styles.range}>
      <FilterNumberInput
        label={`Lowest${unit}`}
        placeholder={`Lowest${unit}`}
        value={range.lowest}
        scale={scale}
        onChange={lowest => onChange({ type: 'value', value: { ...range, lowest } })}
      />
      <FilterNumberInput
        label={`Highest${unit}`}
        placeholder={`Highest${unit}`}
        value={range.highest}
        scale={scale}
        onChange={highest => onChange({ type: 'value', value: { ...range, highest } })}
      />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  range: { flexDirection: 'row', gap: 5 },
}));
