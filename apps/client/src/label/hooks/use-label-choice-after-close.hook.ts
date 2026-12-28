import type { Label } from '@run-my-day/core/label';

import { useChoiceAfterClose } from '../../form/hooks/use-choice-after-close.hook';
import type { LabelChoiceInput } from '../label.domain';

export function useLabelChoiceAfterClose({ labels, manage }: LabelChoiceInput) {
  const edit = useChoiceAfterClose(id => openLabel(labels, id, manage.openEdit), true);
  const deletion = useChoiceAfterClose(id => openLabel(labels, id, manage.openDelete), true);

  return {
    edit: (label: Label) => edit.choose(label.id),
    delete: (label: Label) => deletion.choose(label.id),
    applyChoice: () => {
      edit.applyChoice();
      deletion.applyChoice();
    },
  };
}

function openLabel(labels: Label[], id: string, open: (label: Label) => void): void {
  const label = labels.find(item => item.id === id);

  if (label !== undefined) {
    open(label);
  }
}
