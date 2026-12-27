import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { Dialog } from '../../layout/components/Dialog.component';
import { useMatchHighlight } from '../hooks/use-match-highlight.hook';
import { useShownPick } from '../hooks/use-shown-pick.hook';
import type { AddEntryPickerProps } from '../routine.domain';
import { toAddOptionId, toAddPickerTitle } from '../routine.messages';
import { AddEntryField } from './AddEntryField.component';
import { AddOptionList } from './AddOptionList.component';

const LIST_ID = 'matching-entries';

export function AddEntryPicker({
  routineName,
  title,
  titleError,
  saveError,
  editorError,
  matches,
  canAdd,
  isAdding,
  onChangeTitle,
  onChooseEntry,
  onSubmitTitle,
  onClose,
}: AddEntryPickerProps) {
  const [isHoverShown, setHoverShown] = useState(false);
  const highlight = useMatchHighlight({ title, matches, onChooseEntry, onSubmitTitle });
  const { options, highlightedOption, submittedOption } = highlight;
  const shownPick = useShownPick({
    error: titleError ?? saveError ?? editorError,
    onPick: highlight.choose,
    onClose,
  });
  const shownOption = shownPick.pickedOption ?? highlightedOption;
  const highlightedId = shownOption && toAddOptionId(shownOption);
  const isPicking = shownPick.pickedOption !== null;

  useEffect(() => {
    if (highlightedId !== undefined && Platform.OS === 'web') {
      globalThis.document.getElementById(highlightedId)?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedId]);

  return (
    <Dialog
      title={toAddPickerTitle(routineName)}
      isOpen
      isFullScreenOnPhone
      hasHeaderBar
      onEscape={() => {
        onChangeTitle('');
        onClose();
      }}
      onClose={onClose}
    >
      <AddEntryField
        title={title}
        titleError={titleError}
        saveError={saveError}
        editorError={editorError}
        canAdd={canAdd && !isPicking}
        isAdding={isAdding}
        listId={LIST_ID}
        highlightedId={highlightedId}
        onKeyPress={event => {
          setHoverShown(false);
          highlight.onKeyPress(event);
        }}
        onChangeTitle={value => {
          highlight.reset();
          onChangeTitle(value);
        }}
        onSubmit={() =>
          submittedOption === undefined ? highlight.submit() : shownPick.pick(submittedOption)
        }
      />
      <AddOptionList
        listId={LIST_ID}
        options={options}
        highlightedId={highlightedId}
        isHoverShown={isHoverShown}
        isDisabled={!canAdd || isAdding || isPicking}
        onPointerMove={() => setHoverShown(true)}
        onChoose={shownPick.pick}
      />
    </Dialog>
  );
}
