import { toTaskStepsText } from '@run-my-day/core/task';
import { toStepListRows } from '@run-my-day/core/task-editor';
import { useState } from 'react';
import { View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { useScreenTools } from '../../layout/hooks/use-screen-tools.hook';
import { cardPadding } from '../../layout/layout.domain';
import { useOpenGroups } from '../hooks/use-open-groups.hook';
import { useOpenRow } from '../hooks/use-open-row.hook';
import { useScrollIntoView } from '../hooks/use-scroll-into-view.hook';
import type { StepListProps } from '../step.domain';
import { toRowColumns, type StepRowsContext } from '../step-list-row.domain';
import { AddStepRow } from './AddStepRow.component';
import { StepInsertBar } from './StepInsertBar.component';
import { StepInsertRows } from './StepInsertRows.component';
import { StepListDialogs } from './StepListDialogs.component';
import { StepRows } from './StepRows.component';
import { StepSelectionTools } from './StepSelectionTools.component';

export function StepList({
  steps,
  groups,
  stepsError,
  canEdit,
  isReadOnly,
  stepMode,
  canMarkStepDone,
  selectedKeys,
  stepActions,
  undoControls,
}: StepListProps) {
  const [estimateStepKey, setEstimateStepKey] = useState<string | null>(null);
  const [loopsKey, setLoopsKey] = useState<string | null>(null);
  const [doneStepKey, setDoneStepKey] = useState<string | null>(null);
  const { openGroupKeys, toggleGroupOpen } = useOpenGroups({ groups, steps });
  const mode = toRowMode(isReadOnly, stepMode);
  const { openKey, newKey, openRow, openNewRow, toggleRow } = useOpenRow(mode);
  const headerRef = useScrollIntoView(mode === 'selecting' || mode === 'inserting', 'start');
  const marks = toStepListRows({ groups, steps }, openGroupKeys).map(toRowMarks);
  const list: StepRowsContext = {
    groups,
    steps,
    mode,
    canMarkDone: canMarkStepDone && mode === 'editing',
    columns: toRowColumns(marks),
    selectedKeys,
    openGroupKeys,
    openKey,
    newKey,
    stepActions,
    onOpenRow: openRow,
    onToggleRow: toggleRow,
    onOpenEstimate: setEstimateStepKey,
    onOpenLoops: setLoopsKey,
    onOpenTimeSpent: setDoneStepKey,
    onToggleGroupOpen: toggleGroupOpen,
    onInsertStep: place => {
      const key = stepActions.insertStep(place);
      openNewRow(key);
    },
  };
  const summaryGroups = groups.map(({ key, loopCount }) => ({ id: key, loopCount }));
  const tools = {
    editing: null,
    readOnly: null,
    selecting: (
      <StepSelectionTools
        groups={groups}
        steps={steps}
        selectedKeys={selectedKeys}
        canEdit={canEdit}
        stepActions={stepActions}
        undoControls={undoControls}
      />
    ),
    inserting: <StepInsertBar onCancel={stepActions.stopInserting} />,
  };
  useScreenTools(tools[mode]);

  return (
    <View>
      <SectionHeader ref={headerRef} title="Steps" detail={toTaskStepsText(steps, summaryGroups)} />
      <View role="list" aria-label="Steps">
        {mode === 'inserting' ? <StepInsertRows list={list} /> : <StepRows list={list} />}
      </View>
      {stepsError !== null && (
        <View style={{ paddingHorizontal: cardPadding, paddingVertical: 9 }}>
          <FormErrorMessage message={stepsError} />
        </View>
      )}
      {mode === 'editing' && (
        <AddStepRow
          onAddStep={() => {
            const key = stepActions.addStep();
            openNewRow(key);
          }}
          onAddGroup={() => {
            const key = stepActions.addGroup();
            openNewRow(key);
          }}
        />
      )}
      <StepListDialogs
        steps={steps}
        groups={groups}
        stepActions={stepActions}
        estimateStepKey={estimateStepKey}
        loopsKey={loopsKey}
        doneStepKey={doneStepKey}
        onClose={() => {
          setEstimateStepKey(null);
          setLoopsKey(null);
          setDoneStepKey(null);
        }}
      />
    </View>
  );
}

function toRowMarks(row: ReturnType<typeof toStepListRows>[number]) {
  if (row.type === 'step') {
    return { loopsText: row.loopsText, isWaiting: row.step.waitForDone };
  }

  const loopCount = row.type === 'group' ? row.group.loopCount : 1;
  return { loopsText: loopCount > 1 ? String(loopCount) : '', isWaiting: false };
}

function toRowMode(
  isReadOnly: boolean,
  stepMode: StepListProps['stepMode']
): StepRowsContext['mode'] {
  if (isReadOnly) {
    return 'readOnly';
  }

  return stepMode === 'selecting' || stepMode === 'inserting' ? stepMode : 'editing';
}
