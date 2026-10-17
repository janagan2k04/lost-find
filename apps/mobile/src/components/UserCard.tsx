import type { AdminUser } from '@lostfind/shared';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';
import { AppText } from './AppText';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { Card } from './Card';
import { RoleBadge } from './Pills';

type UserCardProps = {
  user: AdminUser;
  /** Students tab → Promote; Faculty Admins tab → Revoke. */
  action: 'promote' | 'revoke';
  onAction: () => void;
};

/**
 * One user on Manage Users: avatar, name, email, then "Faculty · Reg. no." (Students tab) or
 * "Faculty: UCSC" (Faculty Admins tab), and a small action button.
 * The super admin also appears on the Faculty Admins tab; they get a "Super Admin" badge
 * instead of Revoke, because that role cannot be removed from the app.
 */
export function UserCard({ user, action, onAction }: UserCardProps) {
  const isSuperAdmin = user.role === 'SUPER_ADMIN';
  return (
    <Card>
      <View style={styles.row}>
        <Avatar fullName={user.fullName} photoUrl={user.photoUrl} />
        <View style={styles.flex}>
          <AppText variant="cardTitle" numberOfLines={1}>
            {user.fullName}
          </AppText>
          <AppText variant="body" numberOfLines={1}>
            {user.email}
          </AppText>
          <AppText variant="body" color="secondary" numberOfLines={1}>
            {action === 'revoke'
              ? `Faculty: ${user.faculty}`
              : `${user.faculty} · ${user.registrationNo}`}
          </AppText>
        </View>
        {isSuperAdmin ? (
          <RoleBadge label="Super Admin" />
        ) : (
          <Button
            label={action === 'promote' ? 'Promote' : 'Revoke'}
            variant={action === 'promote' ? 'outline' : 'danger'}
            size="small"
            onPress={onAction}
          />
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1, gap: spacing.xxs },
});
