import type { PendingRegistration } from '@lostfind/shared';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';
import { timeAgo } from '@/utils/format';
import { AppText } from './AppText';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { Card } from './Card';
import { Icon } from './Icon';

type RegistrationCardProps = {
  registration: PendingRegistration;
  /** Super admins see the faculty in front of the degree; faculty admins don't. */
  showFaculty?: boolean;
  onApprove: () => void;
  onReject: () => void;
  /** Spinner on Approve while the request runs (Approve has no confirm dialog). */
  approving?: boolean;
};

/** One pending student on Pending Registrations, with Reject and Approve. */
export function RegistrationCard({
  registration: r,
  showFaculty = false,
  onApprove,
  onReject,
  approving = false,
}: RegistrationCardProps) {
  const faculty = r.faculty === 'Other' ? (r.facultyOther ?? 'Other') : r.faculty;
  return (
    <Card>
      <View style={styles.gap}>
        <View style={styles.headRow}>
          <Avatar fullName={r.fullName} />
          <View style={styles.flex}>
            <AppText variant="cardTitle" numberOfLines={1}>
              {r.fullName}
            </AppText>
            <AppText variant="body" color="secondary">
              {r.registrationNo}
            </AppText>
          </View>
          <AppText variant="counter" color="placeholder">
            {timeAgo(r.requestedAt)}
          </AppText>
        </View>
        <View style={styles.metaRow}>
          <Icon name={showFaculty ? 'building-2' : 'graduation-cap'} size="sm" color="muted" />
          <AppText variant="body" color="secondary" style={styles.flex}>
            {showFaculty ? `${faculty} · ${r.degreeProgramme}` : r.degreeProgramme}
          </AppText>
        </View>
        <View style={styles.metaRow}>
          <Icon name="mail" size="sm" color="muted" />
          <AppText variant="body" color="secondary" style={styles.flex}>
            {r.email}
          </AppText>
        </View>
        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button
              label="Reject"
              variant="danger"
              leadingIcon="x"
              onPress={onReject}
              disabled={approving}
            />
          </View>
          <View style={styles.flex}>
            <Button label="Approve" leadingIcon="check" onPress={onApprove} loading={approving} />
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  gap: { gap: spacing.xs },
  headRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex: { flex: 1 },
});
