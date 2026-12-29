import { toFoundLabels } from '@run-my-day/core/label';
import { View } from 'react-native';

import type { SearchedLabelListProps } from '../label-row.domain';
import { LABEL_KIND_TEXTS } from '../label.messages';
import { FoundLabelRow } from './FoundLabelRow.component';
import { LabelTree } from './LabelTree.component';

export function LabelList({ search, ...props }: SearchedLabelListProps) {
  const { kind, look, list, manage, chosenId, onChoose } = props;

  if (search.trim() === '') {
    return <LabelTree {...props} />;
  }

  return (
    <View role="list" aria-label={LABEL_KIND_TEXTS[kind].title}>
      {toFoundLabels({ labels: list.labels, kind, search }).map(({ label, path }, index) => (
        <FoundLabelRow
          key={label.id}
          label={label}
          path={path}
          index={index}
          look={look}
          count={list.taskCounts[label.id] ?? 0}
          isChosen={label.id === chosenId}
          onChoose={onChoose}
          onEdit={manage.openEdit}
          onDelete={manage.openDelete}
        />
      ))}
    </View>
  );
}
