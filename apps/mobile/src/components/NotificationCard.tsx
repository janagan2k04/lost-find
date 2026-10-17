import type { Notification, NotificationType } from '@lostfind/shared';
import { StyleSheet, View } from 'react-native';
import { colors, radius, sizes, spacing, type IconColor } from '@/theme';
import { timeAgo } from '@/utils/format';
import { AppText } from './AppText';
import { Card } from './Card';
import { Icon, type IconName } from './Icon';

/** Icon and circle colour per notification kind. "Account Approved" is a green check. */
const looks: Record<NotificationType, { icon: IconName; color: IconColor; bg: string }> = {
  ACCOUNT_APPROVED: { icon: 'circle-check', color: 'success', bg: colors.bg.success },
  ACCOUNT_REJECTED: { icon: 'user-x', color: 'danger', bg: colors.bg.danger },
  ROLE_PROMOTED: { icon: 'shield-check', color: 'accent', bg: colors.bg.info },
  ROLE_REVOKED: { icon: 'shield-off', color: 'danger', bg: colors.bg.danger },
  GENERAL: { icon: 'bell', color: 'accent', bg: colors.bg.info },
};

type NotificationCardProps = {
  notification: Pick<Notification, 'type' | 'title' | 'body' | 'createdAt' | 'readAt'>;
};

/** One row on the Notifications tab: icon circle, title, body and "1 day ago". Unread rows get a dot. */
export function NotificationCard({ notification: n }: NotificationCardProps) {
  const look = looks[n.type];
  const unread = n.readAt === null;
  return (
    <Card accessibilityLabel={unread ? `Unread: ${n.title}` : n.title}>
      <View style={styles.row}>
        <View style={[styles.circle, { backgroundColor: look.bg }]}>
          <Icon name={look.icon} size="lg" color={look.color} />
        </View>
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <AppText variant="labelLarge" style={styles.flex}>
              {n.title}
            </AppText>
            {unread && <View style={styles.dot} />}
          </View>
          <AppText variant="body" color="secondary">
            {n.body}
          </AppText>
          <AppText variant="counter" color="secondary">
            {timeAgo(n.createdAt)}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  circle: {
    width: sizes.avatar.sm,
    height: sizes.avatar.sm,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: spacing.xxs },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  flex: { flex: 1 },
  dot: {
    width: sizes.unreadDot,
    height: sizes.unreadDot,
    borderRadius: radius.full,
    backgroundColor: colors.text.danger,
  },
});
