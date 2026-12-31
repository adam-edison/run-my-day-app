import { toTaskStepsText } from '@run-my-day/core/task';
import {
  isGroupPlaceAllowed,
  toEstimatedGroups,
  toPlaceBelow,
  toStepListRows,
} from '@run-my-day/core/task-editor';
import { useState } from 'react';
import { View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { useScreenTools } from '../../layout/hooks/use-screen-tools.hook';
import { cardPadding } from '../../layout/layout.domain';
import { useOpenGroups } from '../hooks/use-open-groups.hook';
import { useFreshRow } from '../hooks/use-fresh-row.hook';
import { useKeptDigits } from '../hooks/use-kept-digits.hook';
import { useStepAdder } from '../hooks/use-step-adder.hook';
import { useScrollIntoView } from '../hooks/use-scroll-into-view.hook';
import type { StepListProps } from '../step.domain';
import { toRowColumns, type StepRowsContext } from '../step-list-row.domain';
import { StepInsertBar } from './StepInsertBar.component';
import { StepInsertRows } from './StepInsertRows.component';
import { StepRows } from './StepRows.component';
import { StepSelectionTools } from './StepSelectionTools.component';
import { StepTimeSpentDialog } from './StepTimeSpentDialog.component';

export function StepList({
  steps,
  groups,
  stepsError,
  saveError,
  canEdit,
  isReadOnly,
  stepMode,
  canMarkStepDone,
  selectedKeys,
  stepActions,
  onOpenItem,
  undoControls,
}: StepListProps) {
  const [doneStepKey, setDoneStepKey] = useState<string | null>(null);
  const { openGroupKeys, toggleGroupOpen } = useOpenGroups({ groups, steps });
  const mode = toRowMode(isReadOnly, stepMode);
  const { freshKey, markFresh } = useFreshRow();
  const doneStep = steps.find(step => step.key === doneStepKey);
  const keptDigits = useKeptDigits(() => setDoneStepKey(null))(`time ${doneStepKey ?? ''}`);
  const openInsert = useStepAdder({
    isActive: canEdit && mode === 'editing',
    saveError,
    isGroupAllowedAt: place => isGroupPlaceAllowed({ groups, steps }, place),
    toPlaceBelow: key => toPlaceBelow({ groups, steps }, key),
    onAdd: (step, place, afterAdd) => {
      const result = stepActions.addStep(step, place);

      if (result.type === 'refused') {
        return result;
      }

      markFresh(result.key);

      if (afterAdd === 'open') {
        onOpenItem(result.key);
      }

      return result;
    },
  });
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
    freshKey,
    dropGroupKey: null,
    stepActions,
    onOpenItem,
    onOpenTimeSpent: setDoneStepKey,
    onToggleGroupOpen: toggleGroupOpen,
    onInsertAt: place => {
      stepActions.stopInserting();
      openInsert(place);
    },
  };
  const summaryGroups = toEstimatedGroups(groups);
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
      {doneStep !== undefined && (
        <StepTimeSpentDialog
          {...keptDigits}
          stepTitle={doneStep.title}
          estimateSeconds={doneStep.estimateSeconds}
          onChoose={timeSpentSeconds => {
            stepActions.markStepDone(doneStep.key, timeSpentSeconds);
            keptDigits.onClose();
          }}
        />
      )}
    </View>
  );
}

function toRowMarks(row: ReturnType<typeof toStepListRows>[number]) {
  if (row.type === 'step') {
    return { loopsText: row.loopsText, isWaiting: row.isWaiting };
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
