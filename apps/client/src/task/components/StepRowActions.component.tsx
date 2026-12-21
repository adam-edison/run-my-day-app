import { View } from 'react-native';

import { MoveButtons } from '../../form/components/MoveButtons.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, spacing } from '../../theme/theme.domain';
import type { StepRowActionsProps } from '../step.domain';
import { StepLoopButton } from './StepLoopButton.component';
import { StepSettingsButton } from './StepSettingsButton.component';

export function StepRowActions({
  name,
  step,
  progressText,
  canEdit,
  onOpenLoopCount,
  onOpenSettings,
  onMoveUp,
  onMoveDown,
}: StepRowActionsProps) {
  const styles = useStyles();
  const canChangeStep = canEdit && step.status !== 'done';

  return (
    <View style={styles.actionLine}>
      <View style={styles.settingButtons}>
        <StepLoopButton
          name={name}
          loopCount={step.loopCount}
          canEdit={canChangeStep}
          onPress={() => onOpenLoopCount(step.key)}
        />
        <StepSettingsButton
          name={name}
          waitForDone={step.waitForDone}
          canEdit={canChangeStep}
          onPress={() => onOpenSettings(step.key)}
        />
        {progressText !== '' && (
          <ThemedText variant="muted" style={styles.progress}>
            {progressText}
          </ThemedText>
        )}
      </View>
      <MoveButtons
        name={name}
        onMoveUp={canEdit ? onMoveUp : null}
        onMoveDown={canEdit ? onMoveDown : null}
      />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  actionLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  settingButtons: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  progress: { fontSize: fontSize.caption },
}));
