import { zodResolver } from '@hookform/resolvers/zod';
import { LIMITS, changePasswordSchema, type ChangePasswordInput } from '@lostfind/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { api } from '@/api';
import { AppText, Button, Header, InfoBox, Input, PasswordRules, Screen } from '@/components';
import { useSignOut } from '@/queries';
import { spacing } from '@/theme';
import { applyFieldErrors, errorMessage } from '@/utils/errors';

const defaultValues: ChangePasswordInput = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};
const fieldNames = Object.keys(defaultValues);

/**
 * `/profile/change-password` — Change Password.
 *
 * The passwords go straight to Asgardeo, which checks the current one and its password
 * policy. Afterwards the user signs in again with the new password: Asgardeo may end the
 * other sessions, and it proves the new password works.
 */
export default function ChangePassword() {
  const signOut = useSignOut();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({ defaultValues, resolver: zodResolver(changePasswordSchema) });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await api.auth.changePassword(values);
    } catch (e) {
      if (!applyFieldErrors(e, setError, fieldNames)) setFormError(errorMessage(e));
      return;
    }
    await signOut();
    router.push({
      pathname: '/login',
      params: { notice: 'Your password has been changed. Sign in with your new password.' },
    });
  });

  return (
    <Screen scroll header={<Header title="Change Password" onBack={() => router.back()} />}>
      <View style={styles.form}>
        <InfoBox>After changing your password you will sign in again with the new one.</InfoBox>

        <Controller
          control={control}
          name="currentPassword"
          render={({ field }) => (
            <Input
              label="Current Password"
              required
              icon="lock"
              placeholder="Your current password"
              secure
              autoComplete="current-password"
              textContentType="password"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              error={errors.currentPassword?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="newPassword"
          render={({ field }) => (
            <View style={styles.password}>
              <Input
                label="New Password"
                required
                icon="lock"
                placeholder="Create a new password"
                secure
                autoComplete="new-password"
                textContentType="newPassword"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                maxLength={LIMITS.passwordMax}
                error={errors.newPassword?.message}
              />
              <PasswordRules password={field.value} />
            </View>
          )}
        />

        <Controller
          control={control}
          name="confirmPassword"
          render={({ field }) => (
            <Input
              label="Confirm New Password"
              required
              icon="lock"
              placeholder="Re-enter your new password"
              secure
              autoComplete="new-password"
              textContentType="newPassword"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              maxLength={LIMITS.passwordMax}
              error={errors.confirmPassword?.message}
            />
          )}
        />

        {formError && (
          <AppText variant="body" color="danger" accessibilityLiveRegion="polite">
            {formError}
          </AppText>
        )}

        <Button label="Change Password" onPress={submit} loading={isSubmitting} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  password: { gap: spacing.xs },
});
