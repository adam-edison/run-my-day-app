import {
  groupStepDrafts,
  type StepListRow,
  toStepListEstimateSeconds,
  toStepListRows,
} from '@run-my-day/core/task-editor';
import { formatEstimate } from '@run-my-day/core/task';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useStepSelection } from '../hooks/use-step-selection.hook';
import type { LoopTarget, StepListProps } from '../task.domain';
import { StepEstimateDialog } from './StepEstimateDialog.component';
import { StepListItem } from './StepListItem.component';
import { StepLoopCountDialog } from './StepLoopCountDialog.component';
import { StepTimeSpentDialog } from './StepTimeSpentDialog.component';

export function StepList({
  steps,
  groups,
  stepsError,
  canEdit,
  onAddStep,
  onRenameStep,
  onSave,
  onChangeStepEstimate,
  onChangeStepLoopCount,
  onMoveStep,
  onDeleteStep,
  onPasteSteps,
  onMarkStepDone,
  onGroupSteps,
  onRenameGroup,
  onChangeGroupLoopCount,
  onUngroup,
  onDropStep,
  onMoveGroup,
}: StepListProps) {
  const [estimateStepKey, setEstimateStepKey] = useState<string | null>(null);
  const [loopTarget, setLoopTarget] = useState<LoopTarget | null>(null);
  const [doneStepKey, setDoneStepKey] = useState<string | null>(null);
  const doneStep = steps.find(step => step.key === doneStepKey);
  const { selectedKeys, selectedSteps, copiedSteps, toggleSelected, copySelected, clearSelected } =
    useStepSelection(steps);
  const rows = toStepListRows({ steps, groups });
  const groupKeys = rows.flatMap(row => (row.type === 'group' ? [row.key] : []));
  const estimateSeconds = toStepListEstimateSeconds({ steps, groups });
  const estimate = formatEstimate(estimateSeconds);
  const stepCount = toStepCount(steps.length);
  const grouping = groupStepDrafts({ steps, groups }, selectedKeys, 'preview');
  const canGroup = grouping.type === 'grouped';

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <ThemedText variant="label">Steps</ThemedText>
        <ThemedText variant="muted">{`${stepCount} · ${estimate}`}</ThemedText>
      </View>
      <View role="list" aria-label="Steps">
        <Sortable.Grid
          columns={1}
          rowGap={spacing.sm}
          data={rows}
          keyExtractor={(row: StepListRow) => row.key}
          customHandle
          dragActivationDelay={0}
          sortEnabled={canEdit}
          renderItem={({ item }) => (
            <StepListItem
              row={item}
              groupPosition={groupKeys.indexOf(item.key) + 1}
              canEdit={canEdit}
              isSelected={selectedKeys.includes(item.key)}
              onSave={onSave}
              onRenameStep={onRenameStep}
              onMoveStep={onMoveStep}
              onDeleteStep={onDeleteStep}
              onRenameGroup={onRenameGroup}
              onUngroup={onUngroup}
              onMoveGroup={onMoveGroup}
              onOpenEstimate={setEstimateStepKey}
              onOpenLoopCount={setLoopTarget}
              onOpenTimeSpent={setDoneStepKey}
              onToggleSelected={toggleSelected}
              onPasteAfter={copiedSteps.length === 0 ? null : key => onPasteSteps(key, copiedSteps)}
            />
          )}
          onDragEnd={({ key, toIndex }) => onDropStep(key, toIndex)}
        />
      </View>
      <FormErrorMessage message={stepsError} />
      {selectedSteps.length > 0 && (
        <View style={styles.selectionActions}>
          <Button
            title={`Copy ${toStepCount(selectedSteps.length)}`}
            variant="secondary"
            disabled={!canEdit}
            onPress={copySelected}
          />
          <Button
            title={`Group ${toStepCount(selectedSteps.length)}`}
            variant="secondary"
            disabled={!canEdit || !canGroup}
            onPress={() => {
              onGroupSteps(selectedKeys);
              clearSelected();
            }}
          />
          {!canGroup && (
            <ThemedText variant="muted">
              To group steps, select steps next to each other. Include every step of a group or
              none.
            </ThemedText>
          )}
        </View>
      )}
      {copiedSteps.length > 0 && (
        <ThemedText variant="muted" aria-live="polite">
          {`${toStepCount(copiedSteps.length)} copied`}
        </ThemedText>
      )}
      <Button title="Add step" disabled={!canEdit} onPress={onAddStep} />
      {estimateStepKey !== null && (
        <StepEstimateDialog
          onChoose={chosenSeconds => {
            onChangeStepEstimate(estimateStepKey, chosenSeconds);
            setEstimateStepKey(null);
          }}
          onClose={() => setEstimateStepKey(null)}
        />
      )}
      {loopTarget !== null && (
        <StepLoopCountDialog
          title={loopTarget.type === 'group' ? 'Group loops' : 'Step loops'}
          onChoose={loopCount => {
            const changeLoopCount =
              loopTarget.type === 'group' ? onChangeGroupLoopCount : onChangeStepLoopCount;
            changeLoopCount(loopTarget.key, loopCount);
            setLoopTarget(null);
          }}
          onClose={() => setLoopTarget(null)}
        />
      )}
      {doneStep !== undefined && (
        <StepTimeSpentDialog
          stepTitle={doneStep.title}
          estimateSeconds={doneStep.estimateSeconds}
          onChoose={timeSpentSeconds => {
            onMarkStepDone(doneStep.key, timeSpentSeconds);
            setDoneStepKey(null);
          }}
          onClose={() => setDoneStepKey(null)}
        />
      )}
    </View>
  );
}

function toStepCount(count: number): string {
  return count === 1 ? '1 step' : `${count} steps`;
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  selectionActions: { gap: spacing.sm },
});
