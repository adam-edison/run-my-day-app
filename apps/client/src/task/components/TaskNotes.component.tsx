import Image from 'lucide-react-native/icons/image';
import { View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { WordButton } from '../../form/components/WordButton.component';
import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { cardPadding } from '../../layout/layout.domain';
import { ADD_IMAGE_TEXTS } from '../../task-image/task-image.messages';
import { themedStyles } from '../../theme/themed-styles.hook';
import { NOTES_PLACE, type TaskNotesProps } from '../notes.domain';
import { AllHeadersButton } from './AllHeadersButton.component';
import { MarkdownField } from './MarkdownField.component';

export function TaskNotes({
  notes,
  notesError,
  canEdit,
  headers,
  image,
  onChangeNotes,
}: TaskNotesProps) {
  const styles = useStyles();
  const noteText = { place: NOTES_PLACE, text: notes };

  return (
    <View style={styles.section}>
      <SectionHeader title="Notes">
        <AllHeadersButton subject="notes" texts={[noteText]} headers={headers} />
        {canEdit && (
          <WordButton
            text={image.isUploading ? ADD_IMAGE_TEXTS.busyTitle : ADD_IMAGE_TEXTS.title}
            icon={Image}
            isBusy={image.isUploading}
            onPress={image.chooseImage}
          />
        )}
      </SectionHeader>
      {canEdit && image.errorMessage !== null && (
        <View style={styles.error}>
          <FormErrorMessage message={image.errorMessage} />
        </View>
      )}
      <MarkdownField
        label="Notes"
        placeholder="Write notes in Markdown"
        emptyText="No notes"
        text={notes}
        errorMessage={notesError}
        canEdit={canEdit}
        headers={headers.toTextHeaders(NOTES_PLACE)}
        onChange={onChangeNotes}
        onMoveCursor={image.moveCursor}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  section: { borderBottomWidth: 1, borderColor: colors.border },
  error: { paddingHorizontal: cardPadding, paddingTop: 9 },
}));
