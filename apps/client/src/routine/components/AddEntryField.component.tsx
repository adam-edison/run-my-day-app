import { View } from 'react-native';

import { AddedMessage } from '../../form/components/AddedMessage.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { SaveStatus } from '../../form/components/SaveStatus.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { cardPadding } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { AddEntryFieldProps } from '../routine.domain';
import { ADD_ENTRY_TEXTS } from '../routine-add.messages';

export function AddEntryField({
  title,
  titleError,
  saveError,
  editorError,
  canAdd,
  isAdding,
  addedName,
  listId,
  highlightedId,
  onKeyPress,
  onChangeTitle,
  onSubmit,
}: AddEntryFieldProps) {
  const styles = useStyles();
  const enterProps = useEnterKey(() => {
    if (canAdd && !isAdding) {
      onSubmit();
    }
  });
  const comboboxAria: object = {
    'aria-controls': listId,
    'aria-activedescendant': highlightedId,
  };

  return (
    <View role="form" aria-label={ADD_ENTRY_TEXTS.formLabel} style={styles.form}>
      <FormField
        {...comboboxAria}
        role="combobox"
        aria-expanded
        aria-busy={isAdding}
        label={ADD_ENTRY_TEXTS.fieldLabel}
        isLabelShown={false}
        placeholder={ADD_ENTRY_TEXTS.placeholder}
        autoCapitalize="sentences"
        autoFocus
        editable={canAdd}
        value={title}
        errorMessage={titleError}
        {...enterProps}
        onKeyPress={event => {
          onKeyPress(event);
          enterProps.onKeyPress?.(event);
        }}
        onChangeText={onChangeTitle}
      />
      <SaveStatus
        isSaving={isAdding}
        savingMessage={ADD_ENTRY_TEXTS.savingMessage}
        saveError={saveError}
      />
      <FormErrorMessage message={editorError} />
      <AddedMessage name={editorError === null ? addedName : null} />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  form: { gap: 7, paddingTop: 8, paddingBottom: 9, paddingHorizontal: cardPadding },
}));
