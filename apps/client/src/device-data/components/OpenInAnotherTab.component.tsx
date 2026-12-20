import { View } from 'react-native';

import { useAppClients } from '../../app.context';
import { Button } from '../../form/components/Button.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';

export function OpenInAnotherTab() {
  const { tabLock } = useAppClients();
  const styles = useStyles();

  return (
    <View style={styles.screen}>
      <ThemedText style={styles.centered}>Run My Day is open in another tab.</ThemedText>
      <Button title="Use here" variant="primary" onPress={() => tabLock.takeOver()} />
    </View>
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
  centered: { textAlign: 'center' },
}));
