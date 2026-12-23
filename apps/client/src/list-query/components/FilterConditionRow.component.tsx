import { type ListOperand, toListOperators, toListValueKind } from '@run-my-day/core/list-query';
import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { FilterConditionRowProps } from '../list-query.domain';
import { toNumberScale, toOperatorChoice } from '../list-query.messages';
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

  const valueField = (
    <FilterValueField
      condition={condition}
      fields={fields}
      onChange={change => onEdit({ type: 'conditionChanged', place, change })}
    />
  );
  const valueKind = toListValueKind(fieldSet, condition.property, condition.operator);
  const isListValue = LIST_VALUE_KINDS.includes(valueKind);

  return (
    <View style={styles.condition}>
      <View style={styles.row}>
        <View style={isListValue ? styles.wrappingChoices : styles.choices}>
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
          {!isListValue && <View style={styles.value}>{valueField}</View>}
        </View>
        <RemoveButton
          label={`Remove filter ${propertyLabel} ${operatorLabel}${valueText}`}
          onPress={() => onEdit({ type: 'itemRemoved', place })}
        />
      </View>
      {isListValue && valueField}
    </View>
  );
}

function toValueText(value: ListOperand | undefined, scale: number): string {
  if (typeof value === 'number') {
    return ` ${value / scale}`;
  }

  return typeof value === 'string' ? ` ${value}` : '';
}

const LIST_VALUE_KINDS: readonly string[] = ['options', 'ids'];

const useStyles = themedStyles(() => ({
  condition: { gap: spacing.xs },
  field: { flexShrink: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  choices: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  wrappingChoices: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  value: { flexDirection: 'row', flexGrow: 1, flexBasis: 0, minWidth: 64, gap: spacing.xs },
}));
