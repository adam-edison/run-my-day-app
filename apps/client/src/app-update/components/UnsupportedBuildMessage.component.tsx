import { Platform, View } from 'react-native';

import { useAppClients } from '../../app.context';
import { Button } from '../../form/components/Button.component';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { AppUpdateInterface } from '../app-update.domain';

const MESSAGE_WIDTH = 448;

export function UnsupportedBuildMessage() {
  const styles = useStyles();

  return (
    <View testID="unsupported-build-message" style={styles.screen}>
      {Platform.OS === 'web' ? <ReloadCard /> : <InstallMessage />}
    </View>
  );
}

function ReloadCard() {
  const { appUpdate } = useAppClients();
  const styles = useStyles();
  const reload = keepMessageAfterFailedReload.bind(undefined, appUpdate);

  return (
    <Card style={styles.card}>
      <ThemedText role="heading" variant="sectionTitle" style={styles.centered}>
        Run My Day needs an update
      </ThemedText>
      <ThemedText style={styles.centered}>
        This version of Run My Day no longer works with the server. Reload to get the new version.
      </ThemedText>
      <Button title="Reload" variant="primary" onPress={reload} />
    </Card>
  );
}

function keepMessageAfterFailedReload(appUpdate: AppUpdateInterface): void {
  appUpdate.reloadIntoSupportedBuild().catch(() => undefined);
}

function InstallMessage() {
  const styles = useStyles();

  return (
    <>
      <ThemedText role="heading" variant="sectionTitle" style={styles.centered}>
        Run My Day needs an update
      </ThemedText>
      <ThemedText style={styles.centered}>
        This version of Run My Day no longer works with the server. Install the new version of the
        app.
      </ThemedText>
    </>
  );
}

const useStyles = themedStyles(colors => ({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    padding: spacing.xxl,
    backgroundColor: colors.background,
  },
  card: { width: '100%', maxWidth: MESSAGE_WIDTH },
  centered: { textAlign: 'center' },
}));
