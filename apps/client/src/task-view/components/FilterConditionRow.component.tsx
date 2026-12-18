import type {
  TaskViewOperand,
  TaskViewOperator,
  TaskViewProperty,
} from '@run-my-day/core/task-view';
import { toOperators, toValueKind } from '@run-my-day/core/task-view-builder';
import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { FilterConditionRowProps } from '../task-view.domain';
import {
  FILTER_PROPERTY_LABELS,
  FILTER_PROPERTY_ORDER,
  toOperatorChoice,
} from '../task-view.messages';
import { ChoiceMenuButton } from './ChoiceMenuButton.component';
import { FilterValueField } from './FilterValueField.component';
import { RemoveButton } from './RemoveButton.component';

const propertyChoices = FILTER_PROPERTY_ORDER.map(property => ({
  value: property,
  label: FILTER_PROPERTY_LABELS[property],
}));

export function FilterConditionRow({ condition, place, tasks, onEdit }: FilterConditionRowProps) {
  const styles = useStyles();
  const operators = toOperators(condition.property);
  const operatorChoices = operators.map(operator =>
    toPropertyOperatorChoice(condition.property, operator)
  );
  const propertyLabel = FILTER_PROPERTY_LABELS[condition.property];
  const chosenOperator = operatorChoices.find(choice => choice.value === condition.operator);
  const operatorLabel = chosenOperator?.spokenLabel ?? chosenOperator?.label ?? '';
  const valueText = toValueText(condition.value);

  const valueField = (
    <FilterValueField
      condition={condition}
      tasks={tasks}
      onChange={change => onEdit({ type: 'conditionChanged', place, change })}
    />
  );
  const valueKind = toValueKind(condition.property, condition.operator);
  const isListValue = LIST_VALUE_KINDS.includes(valueKind);

  return (
    <View style={styles.condition}>
      <View style={styles.row}>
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
        <View style={styles.value}>{!isListValue && valueField}</View>
        <RemoveButton
          label={`Remove filter ${propertyLabel} ${operatorLabel}${valueText}`}
          onPress={() => onEdit({ type: 'itemRemoved', place })}
        />
      </View>
      {isListValue && valueField}
    </View>
  );
}

function toPropertyOperatorChoice(property: TaskViewProperty, operator: TaskViewOperator) {
  const valueKind = toValueKind(property, operator);
  return toOperatorChoice(operator, valueKind === 'date');
}

function toValueText(value: TaskViewOperand | undefined): string {
  return typeof value === 'string' || typeof value === 'number' ? ` ${value}` : '';
}

const LIST_VALUE_KINDS: readonly string[] = ['options', 'ids'];

const useStyles = themedStyles(() => ({
  condition: { gap: spacing.xs },
  field: { flexShrink: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  value: { flexDirection: 'row', flexGrow: 1, flexBasis: 0, minWidth: 64, gap: spacing.xs },
}));
