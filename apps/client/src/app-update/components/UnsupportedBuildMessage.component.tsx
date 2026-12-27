import { Platform, View } from 'react-native';

import { useAppClients } from '../../app.context';
import { Button } from '../../form/components/Button.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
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
  const reload = keepMessageAfterFailedReload.bind(undefined, appUpdate);
  return <Button title="Reload" variant="primary" size="wide" onPress={reload} />;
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
}));
