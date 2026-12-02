import { zodResolver } from '@hookform/resolvers/zod';
import { signInSchema, type SignInInput } from '@lostfind/shared';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { ApiError } from '@/api';
import { AppText, Button, InfoBox, Input, Logo } from '@/components';
import { useSignIn } from '@/queries';
import { colors, radius, sizes, spacing } from '@/theme';
import { errorMessage } from '@/utils/errors';

const defaultValues: SignInInput = { email: '', password: '' };

/**
 * `/login?notice=…` — Sign In. `notice` is shown above the form, e.g. after a password change.
 *
 * The email and password go straight to Asgardeo (through `api.auth.signIn`), never to our
 * API, and are not kept after the attempt. Once signed in, `/` decides where to go: Home,
 * or the waiting / rejected screen.
 */
export default function Login() {
  const insets = useSafeAreaInsets();
  const { notice } = useLocalSearchParams<{ notice?: string }>();
  const signIn = useSignIn();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    getValues,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({ defaultValues, resolver: zodResolver(signInSchema) });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await signIn(values);
      router.replace('/');
    } catch (e) {
      // An unverified address gets the same screen as after Register, with Resend.
      if (e instanceof ApiError && e.code === 'EMAIL_NOT_VERIFIED') {
        router.push({ pathname: '/check-email', params: { email: values.email } });
        return;
      }
      // Don't leave a rejected password in the field.
      if (e instanceof ApiError && e.code === 'INVALID_CREDENTIALS') resetField('password');
      setFormError(errorMessage(e));
    }
  });

  return (
    <View style={styles.root}>
      {/* The campus photo fills the screen; a light-blue fade keeps the logo readable. */}
      <Image
        source={require('../../assets/images/campus.jpg')}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        accessibilityLabel="University of Colombo College House"
      />
      <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.bg.info} stopOpacity="0.95" />
            <Stop offset="0.3" stopColor={colors.bg.info} stopOpacity="0.8" />
            <Stop offset="0.5" stopColor={colors.bg.info} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#sky)" />
      </Svg>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.md },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brand}>
            <Logo size="login" />
            <AppText variant="bodyLarge" align="center">
              Lost something? Found something?{'\n'}Let&apos;s bring it back together.
            </AppText>
          </View>

          <View style={styles.card}>
            <View style={styles.heading}>
              <AppText variant="h1" align="center">
                Welcome Back
              </AppText>
              <AppText variant="bodyLarge" color="secondary" align="center">
                Sign in to your account
              </AppText>
            </View>

            {notice && <InfoBox>{notice}</InfoBox>}

            <Controller
              control={control}
              name="email"
              render={({ field }) => (
                <Input
                  label="University Email Address"
                  icon="mail"
                  placeholder="e.g. 2024cs086@stu.ucsc.cmb.ac.lk"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="username"
                  returnKeyType="next"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  error={errors.email?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field }) => (
                <Input
                  label="Password"
                  icon="lock"
                  placeholder="Password"
                  secure
                  autoComplete="current-password"
                  textContentType="password"
                  returnKeyType="go"
                  onSubmitEditing={submit}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  error={errors.password?.message}
                />
              )}
            />

            <AppText
              variant="labelLarge"
              color="link"
              align="right"
              accessibilityRole="link"
              // Carries the typed email over, so it doesn't have to be entered twice.
              onPress={() =>
                router.push({
                  pathname: '/forgot-password',
                  params: { email: getValues('email').trim() },
                })
              }
            >
              Forgot Password?
            </AppText>

            <Button
              label="Sign In"
              size="large"
              trailingIcon="arrow-right"
              onPress={submit}
              loading={isSubmitting}
              fullWidth
            />

            {formError && (
              <AppText
                variant="body"
                color="danger"
                align="center"
                accessibilityLiveRegion="polite"
              >
                {formError}
              </AppText>
            )}

            <View style={styles.divider} />

            <AppText variant="bodyLarge" color="secondary" align="center">
              Don&apos;t have an account?{' '}
              <AppText
                variant="labelLarge"
                color="link"
                accessibilityRole="link"
                onPress={() => router.replace('/register')}
              >
                Register
              </AppText>
            </AppText>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.surface },
  flex: { flex: 1 },
  // The card sits at the bottom; the logo stays at the top with the photo between them.
  scroll: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    gap: spacing.xl,
  },
  brand: { alignItems: 'center', gap: spacing.lg },
  card: {
    backgroundColor: colors.bg.surface,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    gap: spacing.md,
  },
  heading: { gap: spacing.xxs, marginBottom: spacing.xs },
  divider: { height: sizes.hairline, backgroundColor: colors.border.divider },
});
