import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { PasswordFieldProps } from '../authentication.domain';

const toggleLabels = {
  true: 'Hide password',
  false: 'Show password',
};

export function PasswordField({
  value,
  autoComplete,
  onChangeText,
  onSubmit,
  errorMessage = null,
  hint,
  aboveInput,
}: PasswordFieldProps) {
  const [isShown, setIsShown] = useState(false);
  const styles = useStyles();
  const colors = useThemeColors();
  const Icon = isShown ? EyeOff : Eye;

  const toggle = (
    <Pressable
      role="button"
      aria-label={toggleLabels[`${isShown}`]}
      style={styles.toggle}
      onPress={() => setIsShown(!isShown)}
    >
      <Icon size={18} color={colors.foreground} strokeWidth={iconStrokeWidth} />
    </Pressable>
  );

  return (
    <FormField
      label="Password"
      isCompact
      value={value}
      onChangeText={onChangeText}
      autoCapitalize="none"
      autoComplete={autoComplete}
      secureTextEntry={!isShown}
      onSubmitEditing={onSubmit}
      trailing={toggle}
      errorMessage={errorMessage}
      hint={hint}
      aboveInput={aboveInput}
    />
  );
}

const useStyles = themedStyles(() => ({
  toggle: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 40,
    borderRadius: radius.base,
  },
}));
