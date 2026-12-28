import { useState } from 'react';

import { LabelsPicker } from '../../label/components/LabelsPicker.component';
import { LABEL_KIND_TEXTS } from '../../label/label.messages';
import { FilterAddButton } from '../../list-query/components/FilterAddButton.component';
import type { FilterLabelValueProps } from '../task-view.domain';

export function FilterLabelAdd({ condition, list, onChange }: FilterLabelValueProps) {
  const [isPicking, setPicking] = useState(false);
  const kind = condition.property === 'category' ? 'category' : 'tag';

  return (
    <>
      <FilterAddButton
        label="Add"
        accessibleLabel={`Add ${LABEL_KIND_TEXTS[kind].field}`}
        onPress={() => setPicking(true)}
      />
      {isPicking && (
        <LabelsPicker
          kind={kind}
          list={list}
          chosenTitle="In this filter"
          chosenIds={Array.isArray(condition.value) ? condition.value : []}
          onChange={ids => onChange({ type: 'value', value: ids })}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  );
}
