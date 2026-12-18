import Search from 'lucide-react-native/icons/search';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, type TextInput, View } from 'react-native';

import { AddForm } from '../../form/components/AddForm.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
import { useMatchHighlight } from '../hooks/use-match-highlight.hook';
import { useShownPick } from '../hooks/use-shown-pick.hook';
import type { AddEntryPickerProps, AddOption } from '../routine.domain';
import { ADD_ENTRY_TEXTS, toAddOptionId, toAddPickerTitle } from '../routine.messages';
import { AddOptionGroup } from './AddOptionGroup.component';

const LIST_ID = 'matching-entries';
const listboxRole: object = { role: 'listbox' };
const desktopListHeight = 420;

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
  const styles = useStyles();
  const colors = useThemeColors();
  const isPhone = useScreenSizeName() === 'phone';
  const [isHoverShown, setHoverShown] = useState(false);
  const fieldRef = useRef<ComponentRef<typeof TextInput>>(null);
  const highlight = useMatchHighlight({ title, matches, onChooseEntry, onSubmitTitle });
  const { options, highlightedOption } = highlight;
  const shownPick = useShownPick({
    error: titleError ?? saveError ?? editorError,
    onPick: highlight.choose,
    onClose,
  });
  const shownOption = shownPick.pickedOption ?? highlightedOption;
  const highlightedId = shownOption && toAddOptionId(shownOption);
  const isPicking = shownPick.pickedOption !== null;
  const groups = toOptionGroups(options);
  const comboboxAria: object = {
    'aria-controls': LIST_ID,
    'aria-activedescendant': highlightedId,
  };

  useEffect(() => {
    if (highlightedId !== undefined && Platform.OS === 'web') {
      globalThis.document.getElementById(highlightedId)?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedId]);

  return (
    <Dialog
      title={toAddPickerTitle(routineName)}
      isOpen
      isDismissible
      isFullScreenOnPhone
      onEscape={() => {
        onChangeTitle('');
        onClose();
      }}
      onClose={onClose}
    >
      <View style={styles.body}>
        <AddForm
          texts={ADD_ENTRY_TEXTS}
          value={title}
          fieldError={titleError}
          saveError={saveError}
          canAdd={canAdd && !isPicking}
          isSaving={isAdding}
          unconfirmedSave={null}
          autoFocus
          fieldRef={fieldRef}
          leading={
            <Search
              size={17}
              color={colors.mutedForeground}
              strokeWidth={iconStrokeWidth}
              aria-hidden
            />
          }
          fieldProps={{
            ...comboboxAria,
            role: 'combobox',
            'aria-expanded': true,
            autoCapitalize: 'sentences',
            onKeyPress: event => {
              setHoverShown(false);
              highlight.onKeyPress(event);
            },
          }}
          onChangeValue={value => {
            highlight.reset();
            onChangeTitle(value);
          }}
          onSubmit={() => {
            if (highlight.submittedOption === undefined) {
              highlight.submit();
            } else {
              shownPick.pick(highlight.submittedOption);
            }
          }}
        />
        <FormErrorMessage message={editorError} />
        <ScrollView
          style={[styles.scroll, !isPhone && styles.desktopScroll]}
          keyboardShouldPersistTaps="handled"
        >
          <View
            {...listboxRole}
            nativeID={LIST_ID}
            aria-label="Matching tasks and routines"
            onPointerMove={() => setHoverShown(true)}
          >
            {groups.map(group => (
              <AddOptionGroup
                key={group.key}
                label={group.label}
                options={group.options}
                highlightedId={highlightedId}
                isHoverShown={isHoverShown}
                isDisabled={!canAdd || isAdding || isPicking}
                onChoose={shownPick.pick}
              />
            ))}
          </View>
        </ScrollView>
      </View>
    </Dialog>
  );
}

function toOptionGroups(options: AddOption[]) {
  return [
    { key: 'create', label: null, options: options.filter(option => 'create' in option) },
    { key: 'tasks', label: 'Tasks', options: options.filter(option => 'task' in option) },
    { key: 'routines', label: 'Routines', options: options.filter(option => 'routine' in option) },
  ];
}

const useStyles = themedStyles(() => ({
  body: { flexShrink: 1, minHeight: 0, gap: spacing.md },
  scroll: { flexShrink: 1 },
  desktopScroll: { maxHeight: desktopListHeight },
}));
