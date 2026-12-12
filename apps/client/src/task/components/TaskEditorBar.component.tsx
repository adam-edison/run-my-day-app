import ListChecks from 'lucide-react-native/icons/list-checks';
import Plus from 'lucide-react-native/icons/plus';
import { View } from 'react-native';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { TaskEditorBarProps } from '../task.domain';
import { UndoRedoButtons } from './UndoRedoButtons.component';

export function TaskEditorBar({ undoControls, canEdit, onAddStep, onSelect }: TaskEditorBarProps) {
  const styles = useStyles();

  return (
    <View role="toolbar" aria-label="Task actions" style={styles.bar}>
      <LabeledIconButton
        label="Add step"
        shortLabel="Add"
        icon={Plus}
        disabled={!canEdit}
        onPress={onAddStep}
      />
      <LabeledIconButton
        label="Select steps"
        shortLabel="Select"
        icon={ListChecks}
        disabled={!canEdit}
        onPress={onSelect}
      />
      <UndoRedoButtons {...undoControls} />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  bar: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
}));
