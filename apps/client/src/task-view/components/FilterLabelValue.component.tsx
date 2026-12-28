import { toChosenLabels } from '@run-my-day/core/label';
import { useState } from 'react';

import { LabelsPicker } from '../../label/components/LabelsPicker.component';
import { LABEL_KIND_TEXTS } from '../../label/label.messages';
import { FilterChosenValues } from '../../list-query/components/FilterChosenValues.component';
import type { FilterLabelValueProps } from '../task-view.domain';

export function FilterLabelValue({ condition, list, onChange }: FilterLabelValueProps) {
  const [isPicking, setPicking] = useState(false);
  const kind = condition.property === 'category' ? 'category' : 'tag';
  const chosenIds = Array.isArray(condition.value) ? condition.value : [];
  const chosen = toChosenLabels(list.labels, chosenIds);
  const choices = chosen.map(({ id, name }) => ({ value: id, label: name }));

  return (
    <FilterChosenValues
      label={LABEL_KIND_TEXTS[kind].field}
      values={chosenIds}
      choices={choices}
      onChange={onChange}
      onAdd={() => setPicking(true)}
    >
      {isPicking && (
        <LabelsPicker
          kind={kind}
          list={list}
          chosenTitle="In this filter"
          chosenIds={chosenIds}
          onChange={ids => onChange({ type: 'value', value: ids })}
          onClose={() => setPicking(false)}
        />
      )}
    </FilterChosenValues>
  );
}
