import { View } from 'react-native';

import { useCopiedText } from '../../clipboard/hooks/use-copied-text.hook';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, radius } from '../../theme/theme.domain';
import { MusicLibraryButton } from './MusicLibraryButton.component';

const SETTING_ADDRESS = 'brave://flags/#file-system-access-api';

export function BraveSettingAddress() {
  const styles = useStyles();
  const { copyState, copy } = useCopiedText(SETTING_ADDRESS);

  return (
    <>
      <View style={styles.row}>
        <View style={styles.address}>
          <ThemedText selectable style={styles.addressText}>
            {SETTING_ADDRESS}
          </ThemedText>
        </View>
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  address: {
    flex: 1,
    minWidth: 0,
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  addressText: { fontSize: fontSize.caption },
  button: { flexDirection: 'row', width: 84 },
}));
