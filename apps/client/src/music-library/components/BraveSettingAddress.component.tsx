import { View } from 'react-native';

import { useCopiedText } from '../../clipboard/hooks/use-copied-text.hook';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, radius, spacing } from '../../theme/theme.domain';
import { MusicLibraryButton } from './MusicLibraryButton.component';

const SETTING_ADDRESS = 'brave://flags/#file-system-access-api';

const buttonWidth = 92;

export function BraveSettingAddress() {
  const styles = useStyles();
  const { copyState, copy } = useCopiedText(SETTING_ADDRESS);

  return (
    <>
      <View style={styles.row}>
        <ThemedText selectable style={styles.address}>
          {SETTING_ADDRESS}
        </ThemedText>
        <View aria-live="polite" style={styles.button}>
          <MusicLibraryButton
            title={copyState === 'copied' ? 'Copied' : 'Copy'}
            variant="secondary"
            isDisabled={false}
            onPress={copy}
          />
        </View>
      </View>
      <FormErrorMessage
        message={
          copyState === 'failed'
            ? 'The address could not be copied. Select it, and copy it yourself.'
            : null
        }
      />
    </>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.keyHint,
  },
  address: { flex: 1, minWidth: 0, fontSize: fontSize.label },
  button: { flexDirection: 'row', width: buttonWidth },
}));
