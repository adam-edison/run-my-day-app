import type { TaskViewOperand } from '@run-my-day/core/task-view';
import { toOperators } from '@run-my-day/core/task-view-builder';
import X from 'lucide-react-native/icons/x';
import { Pressable, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { FilterConditionRowProps } from '../task-view.domain';
import {
  FILTER_OPERATOR_LABELS,
  FILTER_PROPERTY_LABELS,
  FILTER_PROPERTY_ORDER,
} from '../task-view.messages';
import { ChoiceMenuButton } from './ChoiceMenuButton.component';
import { FilterConnector } from './FilterConnector.component';
import { FilterValueField } from './FilterValueField.component';

const propertyChoices = FILTER_PROPERTY_ORDER.map(property => ({
  value: property,
  label: FILTER_PROPERTY_LABELS[property],
}));

export function FilterConditionRow({
  condition,
  place,
  group,
  tasks,
  onEdit,
}: FilterConditionRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const operators = toOperators(condition.property);
  const operatorChoices = operators.map(operator => ({
    value: operator,
    label: FILTER_OPERATOR_LABELS[operator],
  }));
  const propertyLabel = FILTER_PROPERTY_LABELS[condition.property];
  const operatorLabel = FILTER_OPERATOR_LABELS[condition.operator];
  const valueText = toValueText(condition.value);

  return (
    <View style={styles.row}>
      <FilterConnector
        index={place.index}
        group={group}
        groupPath={place.groupPath}
        onEdit={onEdit}
      />
      <ChoiceMenuButton
        label="Field"
        value={condition.property}
        choices={propertyChoices}
        onChoose={property =>
          onEdit({ type: 'conditionChanged', place, change: { type: 'property', property } })
        }
      />
      <ChoiceMenuButton
        label="Condition"
        value={condition.operator}
        choices={operatorChoices}
        onChoose={operator =>
          onEdit({ type: 'conditionChanged', place, change: { type: 'operator', operator } })
        }
      />
      <FilterValueField
        condition={condition}
        tasks={tasks}
        onChange={change => onEdit({ type: 'conditionChanged', place, change })}
      />
      <Pressable
        role="button"
        aria-label={`Remove filter ${propertyLabel} ${operatorLabel}${valueText}`}
        style={styles.remove}
        onPress={() => onEdit({ type: 'itemRemoved', place })}
      >
        <X size={16} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      </Pressable>
    </View>
  );
}

function toValueText(value: TaskViewOperand | undefined): string {
  return typeof value === 'string' || typeof value === 'number' ? ` ${value}` : '';
}

const useStyles = themedStyles(() => ({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  remove: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
}));
