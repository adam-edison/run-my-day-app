import { hasLabelName, toFoundLabels } from '@run-my-day/core/label';
import { type ComponentRef, useRef } from 'react';
import { ScrollView, type TextInput, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { SearchField } from '../../form/components/SearchField.component';
import { useAddFieldText } from '../../form/hooks/use-add-field-text.hook';
import { Dialog } from '../../layout/components/Dialog.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { useLabelManage } from '../hooks/use-label-manage.hook';
import type { LabelPickerFrameProps } from '../label-picker.domain';
import { LABEL_KIND_TEXTS, LABELS_LOAD_FAILED } from '../label.messages';
import { CreateLabelRow } from './CreateLabelRow.component';
import { LabelPickerHeading } from './LabelPickerHeading.component';

export function LabelPickerFrame({
  kind,
  list: { phase, labels, labelledTasks, refresh },
  onCreated,
  onClose,
  renderFound,
  children,
}: LabelPickerFrameProps) {
  const styles = useStyles();
  const isPhone = useScreenSizeName() === 'phone';
  const searchRef = useRef<ComponentRef<typeof TextInput>>(null);
  const { text: search, setText, submitText, clearSubmittedText } = useAddFieldText('');
  const manage = useLabelManage({
    labelledTasks,
    onSaved: label => {
      clearSubmittedText();
      onCreated(label);
    },
  });
  const { title, field, many } = LABEL_KIND_TEXTS[kind];
  const name = search.trim();
  const found = toFoundLabels({ labels, kind, search });
  const canCreate = name !== '' && !hasLabelName(labels, kind, name);

  return (
    <Dialog title={field} isOpen isFullScreenOnPhone hasHeaderBar onClose={onClose}>
      <View style={styles.search}>
        <SearchField
          ref={searchRef}
          label={`Search ${many}`}
          isIconShown={false}
          autoFocus={!isPhone}
          value={search}
          onChangeText={setText}
        />
        <FormErrorMessage message={manage.problem} />
      </View>
      {phase === 'loadFailed' && (
        <PageMessage kind="failed" message={LABELS_LOAD_FAILED} onRetry={refresh} />
      )}
      <ScrollView
        aria-label={title}
        style={[styles.list, !isPhone && styles.desktopList]}
        contentContainerStyle={styles.contents}
        keyboardShouldPersistTaps="handled"
      >
        {canCreate && (
          <CreateLabelRow
            kind={kind}
            name={name}
            isDisabled={manage.isSaving}
            onPress={() => {
              submitText();
              manage.create(kind, name);

              if (kind === 'tag') {
                searchRef.current?.focus();
              }
            }}
          />
        )}
        {name === '' ? children : <LabelPickerHeading title={title} />}
        {name !== '' && found.map(({ label, path }) => renderFound(label, path))}
        {name === '' && phase === 'ready' && !labels.some(label => label.kind === kind) && (
          <ThemedText variant="muted" style={styles.empty}>
            {`No ${many} yet. Type a name to create one.`}
          </ThemedText>
        )}
      </ScrollView>
    </Dialog>
  );
}

const desktopListHeight = 420;

const useStyles = themedStyles(() => ({
  search: { gap: 7, paddingBottom: 2, paddingHorizontal: cardPadding },
  list: { flexShrink: 1 },
  desktopList: { maxHeight: desktopListHeight },
  contents: { paddingBottom: 24 },
  empty: { paddingHorizontal: cardPadding, paddingVertical: 14 },
}));
