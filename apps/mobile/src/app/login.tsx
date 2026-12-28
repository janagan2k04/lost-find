import { zodResolver } from '@hookform/resolvers/zod';
import {
  LIMITS,
  signInCodeSchema,
  startSignInSchema,
  type SignInCodeInput,
  type StartSignInInput,
} from '@lostfind/shared';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { api, ApiError, type SignInChallenge } from '@/api';
import { AppText, Button, Input, Logo } from '@/components';
import { useConfirmSignIn } from '@/queries';
import { colors, radius, spacing } from '@/theme';
import { applyFieldErrors, errorMessage } from '@/utils/errors';

/** Seconds before "Resend code" can be pressed again. */
const RESEND_COOLDOWN = 30;

/**
 * `/login` — Sign In, in two steps on one card: the university email address, then the code
 * emailed to it. There is no registration; the first sign-in creates the account. Once signed
 * in, `/` opens Home.
 */
export default function Login() {
  const insets = useSafeAreaInsets();
  // Set once a code has been sent, which moves the card on to the second step.
  const [challenge, setChallenge] = useState<SignInChallenge | null>(null);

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
            {challenge ? (
              <CodeStep
                challenge={challenge}
                onNewCode={setChallenge}
                onChangeEmail={() => setChallenge(null)}
              />
            ) : (
              <EmailStep onCodeSent={setChallenge} />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/** Step 1: checks that the address is a university one, then has a code emailed to it. */
function EmailStep({ onCodeSent }: { onCodeSent: (challenge: SignInChallenge) => void }) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<StartSignInInput>({
    defaultValues: { email: '' },
    resolver: zodResolver(startSignInSchema),
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      onCodeSent(await api.auth.startSignIn(values));
    } catch (e) {
      if (!applyFieldErrors(e, setError, ['email'])) setFormError(errorMessage(e));
    }
  });

  return (
    <>
      <Heading title="Welcome" subtitle="Sign in with your university email" />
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
            returnKeyType="go"
            onSubmitEditing={submit}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            ref={field.ref}
            error={errors.email?.message}
          />
        )}
      />
      <Button
        label="Send Code"
        size="large"
        trailingIcon="arrow-right"
        onPress={submit}
        loading={isSubmitting}
        fullWidth
      />
      {formError && <FormMessage text={formError} error />}
      <AppText variant="helper" color="secondary" align="center">
        By signing in you accept the{' '}
        <AppText
          variant="helper"
          color="link"
          accessibilityRole="link"
          onPress={() => router.push('/terms')}
        >
          Terms and Conditions
        </AppText>{' '}
        and the{' '}
        <AppText
          variant="helper"
          color="link"
          accessibilityRole="link"
          onPress={() => router.push('/privacy')}
        >
          Privacy Policy
        </AppText>
        .
      </AppText>
    </>
  );
}

type CodeStepProps = {
  challenge: SignInChallenge;
  onNewCode: (challenge: SignInChallenge) => void;
  onChangeEmail: () => void;
};

/** Step 2: checks the emailed code and signs in. */
function CodeStep({ challenge, onNewCode, onChangeEmail }: CodeStepProps) {
  const confirmSignIn = useConfirmSignIn();
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignInCodeInput>({
    defaultValues: { code: '' },
    resolver: zodResolver(signInCodeSchema),
  });

  // Count the cooldown down once a second.
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const submit = handleSubmit(async (values) => {
    setMessage(null);
    try {
      await confirmSignIn(challenge, values);
      router.replace('/');
    } catch (e) {
      if (e instanceof ApiError && e.code === 'INVALID_CODE') {
        setError('code', { type: 'server', message: e.message });
      } else setMessage({ text: errorMessage(e), error: true });
    }
  });

  const resend = async () => {
    setResending(true);
    setMessage(null);
    try {
      onNewCode(await api.auth.startSignIn({ email: challenge.email }));
      reset();
      setCooldown(RESEND_COOLDOWN);
      setMessage({ text: 'We sent you a new code.', error: false });
    } catch (e) {
      setMessage({ text: errorMessage(e), error: true });
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      <Heading
        title="Check Your Email"
        subtitle={`Enter the ${LIMITS.signInCodeLength}-digit code we sent to ${challenge.email}`}
      />
      <Controller
        control={control}
        name="code"
        render={({ field }) => (
          <Input
            label="Code"
            secure
            icon="lock"
            placeholder={'0'.repeat(LIMITS.signInCodeLength)}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            returnKeyType="go"
            onSubmitEditing={submit}
            maxLength={LIMITS.signInCodeLength}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            ref={field.ref}
            error={errors.code?.message}
            helper="Can't find it? Check your spam or junk folder."
          />
        )}
      />
      <Button
        label="Sign In"
        size="large"
        trailingIcon="arrow-right"
        onPress={submit}
        loading={isSubmitting}
        disabled={resending}
        fullWidth
      />
      <Button
        label={cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
        variant="outline"
        leadingIcon="refresh-cw"
        onPress={resend}
        loading={resending}
        disabled={cooldown > 0 || isSubmitting}
        fullWidth
      />
      {message && <FormMessage {...message} />}
      <AppText
        variant="labelLarge"
        color="link"
        align="center"
        accessibilityRole="link"
        onPress={onChangeEmail}
      >
        Use a different email
      </AppText>
    </>
  );
}

function Heading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={styles.heading}>
      <AppText variant="h1" align="center">
        {title}
      </AppText>
      <AppText variant="bodyLarge" color="secondary" align="center">
        {subtitle}
      </AppText>
    </View>
  );
}

function FormMessage({ text, error }: { text: string; error: boolean }) {
  return (
    <AppText
      variant="body"
      color={error ? 'danger' : 'secondary'}
      align="center"
      accessibilityLiveRegion="polite"
    >
      {text}
    </AppText>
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
});
