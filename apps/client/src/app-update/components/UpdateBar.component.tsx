import { Text, View } from 'react-native';

import { useAppClients } from '../../app.context';
import { Button } from '../../form/components/Button.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import { useBuildSupportStatus } from '../hooks/use-build-support-status.hook';
import { useAppUpdate } from '../hooks/use-app-update.hook';

export function UpdateBar() {
  const { appUpdate } = useAppClients();
  const { isUpdateWaiting } = useAppUpdate();
  const isSupportedBuild = useBuildSupportStatus() === 'supported';
  const styles = useStyles();

  if (!isUpdateWaiting || !isSupportedBuild) {
    return null;
  }

  return (
    <View testID="update-bar" role="status" style={styles.bar}>
      <Text style={styles.text}>A new version of Run My Day is ready. </Text>
      <Button
        title="Click Here to Update"
        variant="primary"
        onPress={() => void appUpdate.reloadIntoNewBuild()}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.accent,
  },
  text: {
    color: colors.accentForeground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    textAlign: 'center',
  },
}));
