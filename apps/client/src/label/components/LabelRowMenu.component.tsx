import { RowMenu } from '../../layout/components/RowMenu.component';
import type { LabelRowMenuProps } from '../label-row.domain';

export function LabelRowMenu({ label, onEdit, onDelete }: LabelRowMenuProps) {
  const actions = [
    { label: 'Edit', onPress: () => onEdit(label) },
    { label: 'Delete', onPress: () => onDelete(label) },
  ];

  return <RowMenu name={label.name} actions={actions} isInBar />;
}
