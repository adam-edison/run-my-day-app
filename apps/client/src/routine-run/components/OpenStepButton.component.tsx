import { router } from 'expo-router';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { OpenStepButtonProps } from '../routine-run.domain';
import { toStepPath } from '../run-paths';

export function OpenStepButton({ step }: OpenStepButtonProps) {
  const styles = useStyles();
  const stepPath = toStepPath(step);

  return (
    <View style={styles.action}>
      <Button title="Open the step" onPress={() => router.push(stepPath)} />
    </View>
  );
}

const useStyles = themedStyles(() => ({ action: { marginTop: spacing.sm } }));
