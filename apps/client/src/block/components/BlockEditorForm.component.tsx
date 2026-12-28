import {
  toBlockChoices,
  toBlockEntryRow,
  toBlockOutlook,
  toPlannedBlock,
} from '@run-my-day/core/block-screen';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { EditorConfirmations } from '../../form/components/EditorConfirmations.component';
import { EditorHeading } from '../../form/components/EditorHeading.component';
import type { BlockEditorFormProps } from '../block-editor.domain';
import { toBlockEditorError } from '../block.messages';
import { BlockAddSheet } from './BlockAddSheet.component';
import { BlockDetails } from './BlockDetails.component';
import { BlockEntryList } from './BlockEntryList.component';
import { BlockEntrySheet } from './BlockEntrySheet.component';

export function BlockEditorForm({ editor, moment }: BlockEditorFormProps) {
  const { state, savedName, changeSettings } = editor;
  const { phase, isArchived, entries, problem, unconfirmedChange } = state;
  const [isAdding, setIsAdding] = useState(false);
  const [openedKey, setOpenedKey] = useState<string | null>(null);
  const canEdit = phase === 'ready' && !isArchived;
  const rows = entries.map(entry => toBlockEntryRow(entry, moment));
  const openedEntry = entries.find(({ key }) => key === openedKey) ?? null;
  const openedRow = rows.find(({ key }) => key === openedKey);
  const plannedBlock = toPlannedBlock(savedName, state);

  return (
    <View role="form" aria-label="Edit block">
      <EditorHeading
        name={state.name}
        nameError={state.nameError}
        reasons={[toBlockEditorError(problem, unconfirmedChange)]}
        canEdit={canEdit}
        onChangeName={editor.changeName}
      />
      <BlockDetails
        name={savedName}
        outlook={toBlockOutlook(plannedBlock, moment)}
        bufferMinutes={state.bufferMinutes}
        isRepeating={state.isRepeating}
        canEdit={canEdit}
        onChangeBuffer={bufferMinutes => changeSettings({ bufferMinutes })}
        onChangeRepeat={isRepeating => changeSettings({ isRepeating })}
      />
      <BlockEntryList
        rows={rows}
        canEdit={canEdit}
        isArchived={isArchived}
        isAdding={isAdding}
        entryActions={editor.entryActions}
        onOpenEntry={setOpenedKey}
        onOpenAdd={() => setIsAdding(true)}
      />
      <BlockAddSheet
        isOpen={isAdding && !isArchived}
        choices={toBlockChoices(moment)}
        onAdd={editor.addEntry}
        onClose={() => setIsAdding(false)}
      />
      <BlockEntrySheet
        entry={isArchived ? null : openedEntry}
        name={openedRow?.name ?? ''}
        onChangeLimit={editor.changeLimit}
        onOpenRoutine={routineId => {
          setOpenedKey(null);
          router.push({ pathname: '/routines/[id]', params: { id: routineId } });
        }}
        onRemove={key => {
          setOpenedKey(null);
          editor.removeEntry(key);
        }}
        onClose={() => setOpenedKey(null)}
      />
      <EditorConfirmations
        archiveTitle="Archive this block?"
        archiveDetail="Its calendar events stop starting it."
        phase={phase}
        onConfirmArchive={editor.confirmArchive}
        onCancelArchive={editor.cancelArchive}
        onLeave={editor.leaveWithoutChange}
        onCancelLeave={editor.cancelLeave}
      />
    </View>
  );
}
