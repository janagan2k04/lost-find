import { Modal, StyleSheet, View } from 'react-native';
import { colors, elevation, radius, sizes, spacing } from '@/theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

type ConfirmDialogProps = {
  visible: boolean;
  /** Icon in the 48 px circle, e.g. shield-check (Promote), user-x (Reject), trash-2 (Delete). */
  icon: IconName;
  /** info = blue circle + amber action (Promote); danger = red circle + red action (Reject, Revoke, Delete). */
  tone?: 'info' | 'danger';
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** Shows a spinner on the action button while the request runs. */
  loading?: boolean;
};

/**
 * Confirmation over a 50% scrim (super-admin-promote-confirm 1.svg,
 * faculty-admin-reject-registration-confirm.svg). Also used for Delete Post and Mark as Returned / Found.
 */
export function ConfirmDialog({
  visible,
  icon,
  tone = 'info',
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  loading = false,
}: ConfirmDialogProps) {
  const danger = tone === 'danger';
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.scrim}>
        <View style={styles.dialog} accessibilityViewIsModal accessibilityRole="alert">
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: danger ? colors.bg.danger : colors.bg.info },
            ]}
          >
            <Icon name={icon} color={danger ? 'danger' : 'accent'} />
          </View>
          <AppText variant="cardTitle" align="center">
            {title}
          </AppText>
          <AppText variant="body" color="secondary" align="center">
            {message}
          </AppText>
          <View style={styles.actions}>
            <View style={styles.action}>
              <Button label="Cancel" variant="outline" onPress={onCancel} disabled={loading} />
            </View>
            <View style={styles.action}>
              <Button
                label={confirmLabel}
                variant={danger ? 'danger' : 'primary'}
                onPress={onConfirm}
                loading={loading}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  dialog: {
    width: sizes.dialogWidth,
    maxWidth: '100%',
    backgroundColor: colors.bg.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    paddingTop: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs,
    ...elevation.dialog,
  },
  iconCircle: {
    width: sizes.dialogIcon,
    height: sizes.dialogIcon,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  actions: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch', marginTop: spacing.md },
  action: { flex: 1 },
});
