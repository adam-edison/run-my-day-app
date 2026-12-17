import ListChecks from 'lucide-react-native/icons/list-checks';
import { StyleSheet, View } from 'react-native';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import type { RoutineEditorBarProps } from '../routine.domain';

export function RoutineEditorBar({ canEdit, onSelect }: RoutineEditorBarProps) {
  return (
    <View role="toolbar" aria-label="Routine actions" style={styles.bar}>
      <LabeledIconButton
        label="Select tasks and routines"
        shortLabel="Select"
        icon={ListChecks}
        disabled={!canEdit}
        onPress={onSelect}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row' },
});
