import {
  dayOfTheMonthSchema,
  monthlyDaySchema,
  monthlyOnChoiceSchema,
  monthlyPositionSchema,
  monthSchema,
} from '@run-my-day/core/task';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import type { RepeatDateFieldsProps } from '../repeat.domain';
import {
  DAY_OF_MONTH_CHOICES,
  DAY_OF_MONTH_HINT,
  MONTH_CHOICES,
  MONTHLY_DAY_CHOICES,
  MONTHLY_ON_CHOICES,
  MONTHLY_POSITION_CHOICES,
  WEEKDAY_HINT,
  YEARLY_DAY_HINT,
} from '../task.messages';

export function RepeatDateFields({ repeat, canEdit, onChangeRepeat }: RepeatDateFieldsProps) {
  const isMonthly = repeat.unit === 'months';
  const isMonthlyDay = isMonthly && repeat.monthlyOn === 'day';
  const isMonthlyPosition = isMonthly && repeat.monthlyOn === 'position';
  const dayHint = repeat.unit === 'years' ? YEARLY_DAY_HINT : DAY_OF_MONTH_HINT;
  const dayOfMonthField = (
    <ChoiceField
      label="Day"
      description={dayHint}
      choices={DAY_OF_MONTH_CHOICES}
      selectedValue={String(repeat.dayOfMonth)}
      emptyLabel="Choose a day"
      disabled={!canEdit}
      onChoose={value => {
        const number = Number(value);
        const dayOfMonth = dayOfTheMonthSchema.parse(number);
        onChangeRepeat({ ...repeat, dayOfMonth });
      }}
    />
  );

  return (
    <>
      {isMonthly && (
        <ChoiceField
          label="On"
          choices={MONTHLY_ON_CHOICES}
          selectedValue={repeat.monthlyOn}
          emptyLabel="Choose a day"
          disabled={!canEdit}
          onChoose={value =>
            onChangeRepeat({ ...repeat, monthlyOn: monthlyOnChoiceSchema.parse(value) })
          }
        />
      )}
      {isMonthlyDay && dayOfMonthField}
      {isMonthlyPosition && (
        <ChoiceField
          label="Which one"
          choices={MONTHLY_POSITION_CHOICES}
          selectedValue={String(repeat.position)}
          emptyLabel="Choose one"
          disabled={!canEdit}
          onChoose={value => {
            const number = Number(value);
            const position = monthlyPositionSchema.parse(number);
            onChangeRepeat({ ...repeat, position });
          }}
        />
      )}
      {isMonthlyPosition && (
        <ChoiceField
          label="Day of the week"
          description={WEEKDAY_HINT}
          choices={MONTHLY_DAY_CHOICES}
          selectedValue={repeat.positionDay}
          emptyLabel="Choose a day"
          disabled={!canEdit}
          onChoose={value =>
            onChangeRepeat({ ...repeat, positionDay: monthlyDaySchema.parse(value) })
          }
        />
      )}
      {repeat.unit === 'years' && (
        <ChoiceField
          label="Month"
          choices={MONTH_CHOICES}
          selectedValue={String(repeat.month)}
          emptyLabel="Choose a month"
          disabled={!canEdit}
          onChoose={value => {
            const number = Number(value);
            const month = monthSchema.parse(number);
            onChangeRepeat({ ...repeat, month });
          }}
        />
      )}
      {repeat.unit === 'years' && dayOfMonthField}
    </>
  );
}
