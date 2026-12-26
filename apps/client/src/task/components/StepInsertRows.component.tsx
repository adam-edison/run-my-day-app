import { toStepInsertRows } from '@run-my-day/core/task-editor';
import { View } from 'react-native';

import { InsertLine } from '../../form/components/InsertLine.component';
import type { StepRowsProps } from '../step-list-row.domain';
import { StepListRowView } from './StepListRowView.component';

export function StepInsertRows({ list }: StepRowsProps) {
  const { groups, steps, openGroupKeys } = list;
  const rows = toStepInsertRows({ groups, steps }, openGroupKeys);

  return (
    <View>
      {rows.map(row =>
        row.type === 'gap' ? (
          <InsertLine
            key={row.key}
            label={row.label}
            onPress={() => list.onInsertStep(row.place)}
          />
        ) : (
          <StepListRowView key={row.key} row={row} list={list} />
        )
      )}
    </View>
  );
}
