import ImagePlus from 'lucide-react-native/icons/image-plus';
import { View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { WordButton } from '../../form/components/WordButton.component';
import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { cardPadding } from '../../layout/layout.domain';
import { ADD_IMAGE_TEXTS } from '../../task-image/task-image.messages';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { TaskNotesProps } from '../notes.domain';
import { MarkdownField } from './MarkdownField.component';

export function TaskNotes({ notes, notesError, canEdit, image, onChangeNotes }: TaskNotesProps) {
  const styles = useStyles();

  return (
    <View style={styles.section}>
      <SectionHeader title="Notes">
        {canEdit && (
          <WordButton
            text={image.isUploading ? ADD_IMAGE_TEXTS.busyTitle : ADD_IMAGE_TEXTS.title}
            icon={ImagePlus}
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
