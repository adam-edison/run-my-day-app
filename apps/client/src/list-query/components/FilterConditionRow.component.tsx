import {
  type ListOperand,
  type ListValueKind,
  toListOperators,
  toListValueKind,
  toNumberRange,
} from '@run-my-day/core/list-query';
import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { FilterConditionRowProps, FilterIdsProps } from '../list-query.domain';
import { toNumberScale, toOperatorChoice } from '../list-query.messages';
import { toShownNumber } from '../number-scale.helpers';
import { ChoiceMenuButton } from './ChoiceMenuButton.component';
import { FilterValueField } from './FilterValueField.component';
import { RemoveButton } from './RemoveButton.component';

export function FilterConditionRow<Property extends string>({
  condition,
  place,
  fields,
  onEdit,
}: FilterConditionRowProps<Property>) {
  const styles = useStyles();
  const { fieldSet, labels, order } = fields;
  const propertyChoices = order.map(property => ({ value: property, label: labels[property] }));
  const operators = toListOperators(fieldSet, condition.property);
  const operatorChoices = operators.map(operator => {
    const kind = toListValueKind(fieldSet, condition.property, operator);
    return toOperatorChoice(operator, kind === 'date');
  });
  const propertyLabel = labels[condition.property];
  const chosenOperator = operatorChoices.find(choice => choice.value === condition.operator);
  const operatorLabel = chosenOperator?.spokenLabel ?? chosenOperator?.label ?? '';
  const scale = toNumberScale(fields, condition.property);
  const valueText = toValueText(condition.value, scale);

  const valueProps: FilterIdsProps<Property> = {
    condition,
    onChange: change => onEdit({ type: 'conditionChanged', place, change }),
  };
  const valueField = <FilterValueField {...valueProps} fields={fields} />;
  const valueKind = toListValueKind(fieldSet, condition.property, condition.operator);
  const isOnOwnLine = OWN_LINE_VALUE_KINDS.includes(valueKind);

  return (
    <View style={styles.condition}>
      <View style={styles.row}>
        <View style={isOnOwnLine ? styles.wrappingChoices : styles.choices}>
          <View style={styles.field}>
            <ChoiceMenuButton
              label="Field"
              value={condition.property}
              choices={propertyChoices}
              onChoose={property =>
                onEdit({ type: 'conditionChanged', place, change: { type: 'property', property } })
              }
            />
          </View>
          <ChoiceMenuButton
            label="Condition"
            value={condition.operator}
            choices={operatorChoices}
            onChoose={operator =>
              onEdit({ type: 'conditionChanged', place, change: { type: 'operator', operator } })
            }
          />
          {valueKind === 'values' && fields.renderAddValue?.(valueProps)}
          {!isOnOwnLine && <View style={styles.value}>{valueField}</View>}
        </View>
        <RemoveButton
          label={`Remove filter ${propertyLabel} ${operatorLabel}${valueText}`}
          onPress={() => onEdit({ type: 'itemRemoved', place })}
        />
      </View>
      {isOnOwnLine && valueField}
    </View>
  );
}

function toValueText(value: ListOperand | undefined, scale: number): string {
  if (typeof value === 'number') {
    return ` ${toShownNumber(value, scale)}`;
  }

  if (typeof value === 'string') {
    return ` ${value}`;
  }

  const { lowest, highest } = toNumberRange(value);

  if (lowest === undefined && highest === undefined) {
    return '';
  }

  const lowestText = lowest === undefined ? 'no lowest' : `${toShownNumber(lowest, scale)}`;
  const highestText = highest === undefined ? 'no highest' : `${toShownNumber(highest, scale)}`;
  return ` ${lowestText} and ${highestText}`;
}

const OWN_LINE_VALUE_KINDS: readonly ListValueKind[] = ['options', 'ids', 'values', 'numberRange'];

const useStyles = themedStyles(() => ({
  condition: { gap: 5 },
  field: { flexShrink: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  choices: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 5 },
  wrappingChoices: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  value: { flexDirection: 'row', flexGrow: 1, flexBasis: 0, minWidth: 64, gap: 5 },
}));
