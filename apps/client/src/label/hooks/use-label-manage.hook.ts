import {
  type Label,
  type LabelColor,
  labelColorSchema,
  type LabelKind,
  type LabelledTask,
  toLabelledTaskCount,
} from '@run-my-day/core/label';
import { createLabelManageMachine, type LabelProblem } from '@run-my-day/core/label-screen';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useAddedName } from '../../form/hooks/use-added-name.hook';
import type { LabelManage, LabelManageInput } from '../label.domain';
import { toDeleteDetail, toLabelProblemText } from '../label.messages';

export function useLabelManage({
  labelledTasks,
  onSaved,
  onMoveRefused,
}: LabelManageInput): LabelManage {
  const { labelApi } = useAppClients();
  const [effects] = useState(() => ({ latest: { onSaved, onMoveRefused } }));
  effects.latest = { onSaved, onMoveRefused };
  const [refusedMoveCount, setRefusedMoveCount] = useState(0);
  const [machine] = useState(() =>
    createLabelManageMachine(labelApi, {
      finishSave: label => {
        added.show(label.name);
        effects.latest.onSaved?.(label);
      },
      finishRefusedMove: (problem, movedKind) => {
        setRefusedMoveCount(count => count + 1);
        effects.latest.onMoveRefused?.(problem, movedKind);
      },
    })
  );
  const [snapshot, send] = useMachine(machine);
  const { draft, draftProblem, deletedLabel, deleteProblem } = snapshot.context;
  const added = useAddedName(draft !== null);
  const kind = draft?.kind ?? deletedLabel?.kind ?? 'tag';
  const problem = toProblemText(draftProblem, kind);

  return {
    problem,
    isSaving: snapshot.matches('saving'),
    dialogsProps: {
      draft,
      kind,
      draftProblem: problem,
      isSaving: snapshot.matches('saving'),
      onChangeDraft: changes => send({ type: 'draftChanged', changes }),
      addedName: added.name,
      onSaveDraft: () => {
        added.hide();
        send({ type: 'saveRequested', nextColor: null });
      },
      onSaveAndAddNext: () => {
        added.hide();
        send({ type: 'saveRequested', nextColor: toRandomColor() });
      },
      onCloseDraft: () => send({ type: 'draftClosed' }),
      isDeleteOpen: deletedLabel !== null,
      deleteDetail: toDetail(deletedLabel, labelledTasks),
      deleteProblem: toProblemText(deleteProblem, kind),
      isDeleting: snapshot.matches('deleting'),
      onConfirmDelete: () => send({ type: 'deleteConfirmed' }),
      onCloseDelete: () => send({ type: 'deleteClosed' }),
    },
    openNew: newKind =>
      send({
        type: 'draftOpened',
        draft: { id: null, kind: newKind, name: '', color: toRandomColor() },
      }),
    openEdit: ({ id, kind: labelKind, name, color }) =>
      send({ type: 'draftOpened', draft: { id, kind: labelKind, name, color } }),
    openDelete: label => send({ type: 'deleteOpened', label }),
    create: (newKind: LabelKind, name: string) =>
      send({
        type: 'createRequested',
        draft: { id: null, kind: newKind, name, color: toRandomColor() },
      }),
    move: (movedKind, request) => send({ type: 'moveRequested', kind: movedKind, request }),
    refusedMoveCount,
  };
}

function toProblemText(problem: LabelProblem | null, kind: LabelKind): string | null {
  return problem === null ? null : toLabelProblemText(problem, kind);
}

function toDetail(label: Label | null, tasks: LabelledTask[]): string {
  if (label === null) {
    return '';
  }

  const taskCount = toLabelledTaskCount(tasks, label.id);
  return toDeleteDetail(label.name, taskCount);
}

function toRandomColor(): LabelColor {
  const { options } = labelColorSchema;
  const index = Math.floor(Math.random() * options.length);
  return options[index] ?? 'charcoal';
}
