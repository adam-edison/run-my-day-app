import Layers from 'lucide-react-native/icons/layers';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { cardPadding } from '../../layout/layout.domain';
import type { StepDigitEntry } from '../step-dialog.domain';
import type { StepGroupSettingsProps } from '../task.domain';
import { StepDigitDialogs } from './StepDigitDialogs.component';
import { StepNameField } from './StepNameField.component';
import { SettingValueRow } from '../../layout/components/SettingValueRow.component';

export function StepGroupSettings({
  group,
  stepActions,
  nameError,
  canEdit,
  onUngroup,
}: StepGroupSettingsProps) {
  const [openEntry, setOpenEntry] = useState<StepDigitEntry | null>(null);
  const { key, name, loopCount } = group;

  return (
    <>
      <StepNameField
        label="Group name"
        name={name}
        error={nameError}
        canEdit={canEdit}
        onChangeName={value => stepActions.renameGroup(key, value)}
      />
      <SettingValueRow
        label="Loops"
        value={String(loopCount)}
        canEdit={canEdit}
        onPress={() => setOpenEntry('loops')}
      />
      {canEdit && (
        <View style={styles.ungroup}>
          <Button title="Ungroup" icon={Layers} onPress={onUngroup} />
        </View>
      )}
      <StepDigitDialogs
        openEntry={openEntry}
        name={name}
        isGroup
        onChooseLength={() => undefined}
        onChooseLoops={value => stepActions.changeGroupLoopCount(key, value)}
        onClose={() => setOpenEntry(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  ungroup: { paddingVertical: 14, paddingHorizontal: cardPadding },
});
