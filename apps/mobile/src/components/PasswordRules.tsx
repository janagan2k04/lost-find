import { PASSWORD_RULES } from '@lostfind/shared';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

/**
 * The password policy as a live checklist under a new-password field: each rule turns green
 * once the typed password meets it, the same list Asgardeo shows on its own pages.
 */
export function PasswordRules({ password }: { password: string }) {
  return (
    <View style={styles.list} accessibilityLabel="Password requirements">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <View
            key={rule.label}
            style={styles.row}
            accessibilityLabel={`${rule.label}: ${met ? 'met' : 'not met'}`}
          >
            <Icon
              name={met ? 'circle-check' : 'circle'}
              size="xs"
              color={met ? 'success' : 'muted'}
            />
            <AppText variant="body" color={met ? 'success' : 'secondary'}>
              {rule.label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.xxs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
