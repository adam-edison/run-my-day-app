import ListChecks from 'lucide-react-native/icons/list-checks';
import Plus from 'lucide-react-native/icons/plus';
import Save from 'lucide-react-native/icons/save';
import { View } from 'react-native';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { TaskEditorBarProps } from '../task.domain';

export function TaskEditorBar({
  canEdit,
  isSaving,
  onAddStep,
  onSelect,
  onSave,
}: TaskEditorBarProps) {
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
      <LabeledIconButton
        label="Save"
        shortLabel={isSaving ? 'Saving' : 'Save'}
        icon={Save}
        variant="primary"
        disabled={!canEdit}
        isBusy={isSaving}
        onPress={onSave}
      />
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
