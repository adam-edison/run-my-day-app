import { toChosenLabels, toLabelPath, toLabelRows } from '@run-my-day/core/label';
import { View } from 'react-native';

import { useLabelFolds } from '../hooks/use-label-folds.hook';
import { toToggledIds } from '../label-rows.helpers';
import type { LabelsPickerProps } from '../label-picker.domain';
import { LABEL_KIND_TEXTS } from '../label.messages';
import { ChosenLabelRow } from './ChosenLabelRow.component';
import { LabelPickerFrame } from './LabelPickerFrame.component';
import { LabelPickerHeading } from './LabelPickerHeading.component';
import { LabelPickRow } from './LabelPickRow.component';
import { TagTreeRow } from './TagTreeRow.component';

export function LabelsPicker({
  kind,
  list,
  chosenTitle,
  chosenIds,
  onChange,
  onEditList,
  onClose,
}: LabelsPickerProps) {
  const { labels } = list;
  const folds = useLabelFolds(labels);
  const chosen = toChosenLabels(labels, chosenIds);
  const rows = toLabelRows({ labels, kind, collapsedIds: folds.collapsedIds });

  return (
    <LabelPickerFrame
      kind={kind}
      list={list}
      onCreated={({ id }) => onChange([...chosenIds, id])}
      onClose={onClose}
      renderFound={(label, path) => (
        <LabelPickRow
          key={label.id}
          label={label}
          info={path === '' ? '' : `In ${path}`}
          role="checkbox"
          isChosen={chosenIds.includes(label.id)}
          onPress={() => {
            const ids = toToggledIds(chosenIds, label.id);
            onChange(ids);
          }}
        />
      )}
    >
      {chosen.length > 0 && (
        <>
          <LabelPickerHeading title={chosenTitle} />
          <View role="list" aria-label={chosenTitle}>
            {chosen.map(label => (
              <ChosenLabelRow
                key={label.id}
                label={label}
                path={toLabelPath(labels, label.id)}
                onRemove={() => {
                  const ids = toToggledIds(chosenIds, label.id);
                  onChange(ids);
                }}
              />
            ))}
          </View>
        </>
      )}
      <LabelPickerHeading
        title={`All ${LABEL_KIND_TEXTS[kind].many}`}
        folds={kind === 'tag' ? folds : undefined}
        onEditList={onEditList}
      />
      <View role="list" aria-label={`All ${LABEL_KIND_TEXTS[kind].many}`}>
        {rows.map(row => (
          <TagTreeRow
            key={row.label.id}
            row={row}
            isChosen={chosenIds.includes(row.label.id)}
            onToggleFold={folds.toggle}
            onPress={() => {
              const ids = toToggledIds(chosenIds, row.label.id);
              onChange(ids);
            }}
          />
        ))}
      </View>
    </LabelPickerFrame>
  );
}
