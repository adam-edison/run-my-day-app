import Send from 'lucide-react-native/icons/send';
import X from 'lucide-react-native/icons/x';
import { Pressable, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { QuickAddBoxProps } from '../quick-add-box.domain';
import { useEnterKey } from '../hooks/use-enter-key.hook';
import { useFocusAfterSave } from '../hooks/use-focus-after-save.hook';
import { FormField } from './FormField.component';
import { IconButton } from './IconButton.component';
import { SaveStatus } from './SaveStatus.component';

export function QuickAddBox({
  texts,
  value,
  fieldError,
  saveError,
  canAdd,
  isSaving,
  unconfirmedSave,
  autoFocus = false,
  chips,
  footer,
  closeLabel,
  onChangeValue,
  onAdd,
  onClose,
}: QuickAddBoxProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const canChoose = canAdd && !isSaving;
  const canSubmit = canChoose && value.trim() !== '';
  const enterProps = useEnterKey(() => {
    if (canChoose) {
      onAdd();
    }
  });
  const fieldRef = useFocusAfterSave(isSaving);

  return (
    <View role="form" aria-label={texts.formLabel} style={styles.form}>
      <View style={styles.box}>
        <FormField
          ref={fieldRef}
          label={texts.fieldLabel}
          isLabelShown={false}
          placeholder={texts.placeholder}
          value={value}
          errorMessage={fieldError}
          valueStyle={styles.title}
          trailing={
            isSaving ? undefined : <IconButton label={closeLabel} icon={X} onPress={onClose} />
          }
          onChangeText={onChangeValue}
          editable={canAdd}
          autoFocus={autoFocus}
          aria-busy={isSaving}
          {...enterProps}
        />
        <View style={styles.bottomRow}>
          <View style={styles.chips}>{chips}</View>
          <Pressable
            role="button"
            aria-label={texts.addLabel}
            disabled={!canSubmit}
            style={[styles.add, !canSubmit && styles.disabled]}
            onPress={onAdd}
          >
            <Send
              size={17}
              color={colors.primaryForeground}
              strokeWidth={iconStrokeWidth}
              aria-hidden
            />
          </Pressable>
        </View>
        {footer}
      </View>
      <SaveStatus
        isSaving={isSaving}
        savingMessage={texts.savingMessage}
        saveError={saveError}
        unconfirmedSave={unconfirmedSave}
      />
    </View>
  );
}

const useStyles = themedStyles((colors, sizes) => ({
  form: { gap: spacing.md },
  box: {
    gap: spacing.sm,
    padding: sizes.quickAddPadding,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  title: {
    height: 44,
    paddingHorizontal: spacing.xs,
    borderWidth: 0,
    backgroundColor: 'transparent',
    fontFamily: fontFamily.medium,
    fontSize: fontSize.cardTitle,
  },
  bottomRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs },
  chips: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  add: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  disabled: { opacity: 0.45 },
}));
