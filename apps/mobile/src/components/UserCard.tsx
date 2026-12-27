import type { AdminUser } from '@lostfind/shared';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';
import { AppText } from './AppText';
import { Avatar } from './Avatar';
import { Card } from './Card';
import { RoleBadge } from './Pills';

/** One user on the admin's Users screen: avatar, name, email and "Faculty · Reg. no.". */
export function UserCard({ user }: { user: AdminUser }) {
  // Both are optional profile details, so either may be missing.
  const details = [user.faculty, user.registrationNo].filter(Boolean).join(' · ');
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
          {!!details && (
            <AppText variant="body" color="secondary" numberOfLines={1}>
              {details}
            </AppText>
          )}
        </View>
        {user.role === 'ADMIN' && <RoleBadge label="Admin" />}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1, gap: spacing.xxs },
});
