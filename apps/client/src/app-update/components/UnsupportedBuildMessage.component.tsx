import { Platform, Pressable, View } from 'react-native';

import { useAppClients } from '../../app.context';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import type { AppUpdateInterface } from '../app-update.domain';

export function UnsupportedBuildMessage() {
  const styles = useStyles();
  const isWeb = Platform.OS === 'web';
  const nextStep = isWeb ? 'Reload to get the new version.' : 'Install the new version of the app.';

  return (
    <View testID="unsupported-build-message" style={styles.screen}>
      <ThemedText role="heading" style={styles.title}>
        Run My Day needs an update
      </ThemedText>
      <ThemedText style={styles.text}>
        {`This version of Run My Day no longer works with the server. ${nextStep}`}
      </ThemedText>
      {isWeb && <ReloadButton />}
    </View>
  );
}

function ReloadButton() {
  const { appUpdate } = useAppClients();
  const styles = useStyles();
  const reload = keepMessageAfterFailedReload.bind(undefined, appUpdate);

  return (
    <Pressable role="button" style={styles.button} onPress={reload}>
      <ThemedText style={styles.buttonTitle}>Reload</ThemedText>
    </Pressable>
  );
}

function keepMessageAfterFailedReload(appUpdate: AppUpdateInterface): void {
  appUpdate.reloadIntoSupportedBuild().catch(() => undefined);
}

const useStyles = themedStyles(colors => ({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    backgroundColor: colors.background,
  },
  title: { textAlign: 'center', fontFamily: fontFamily.semibold, fontSize: 20, lineHeight: 26 },
  text: { textAlign: 'center', fontSize: 15.5, lineHeight: 22 },
  button: {
    justifyContent: 'center',
    height: 44,
    paddingHorizontal: 24,
    borderRadius: radius.base,
    backgroundColor: colors.primary,
  },
  buttonTitle: {
    color: colors.primaryForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
  },
}));
