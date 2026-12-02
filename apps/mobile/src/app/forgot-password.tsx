import { LIMITS, PASSWORD_RULES } from '@lostfind/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api, type RecoveryField, type RecoveryStep } from '@/api';
import {
  AppText,
  Button,
  ErrorState,
  Header,
  Input,
  LoadingState,
  PasswordRules,
  Screen,
  StatusPanel,
} from '@/components';
import { usePasswordRecoveryStart } from '@/queries';
import { spacing } from '@/theme';
import { errorMessage } from '@/utils/errors';

type Action = Extract<RecoveryStep, { status: 'step' }>['actions'][number];

/** Our own field for repeating the new password, used when Asgardeo's step asks only once. */
const CONFIRM = 'confirm-password';

/**
 * `/forgot-password?email=…` — Forgot Password, inside the app.
 *
 * Asgardeo runs the recovery and decides the steps (with Email OTP: email → the code it
 * emailed → a new password); this screen shows whichever step it sends back. The new
 * password goes to Asgardeo only.
 */
export default function ForgotPassword() {
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const first = usePasswordRecoveryStart();
  // Every step after the first comes from our own answers.
  const [next, setNext] = useState<RecoveryStep | null>(null);
  const step = next ?? first.data;
  const [values, setValues] = useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // The email field starts with the address typed on the Login screen.
  const valueFor = (field: RecoveryField) =>
    values[field.id] ?? (field.kind === 'email' ? email : '');

  const submit = async (action: Action) => {
    if (step?.status !== 'step') return;
    const current = Object.fromEntries(step.fields.map((f) => [f.id, valueFor(f)]));
    const answers = { ...values, ...current };
    // A resend sends no answers, so there is nothing to check.
    const errors = action.resend ? {} : validate(step.fields, answers, ownConfirm(step.fields));
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setBusy(true);
    setFormError(null);
    setNotice(null);
    try {
      const inputs: Record<string, string> = {};
      if (!action.resend) {
        for (const field of step.fields) inputs[field.id] = valueOf(field, answers);
      }
      const result = await api.auth.continuePasswordRecovery({
        flowId: step.flowId,
        actionId: action.id,
        inputs,
      });
      setNext(result);
      setValues({});
      setFormError(result.status === 'step' ? result.error : null);
      // Same wording whether or not the address has an account.
      if (action.resend) setNotice('If the email has an account, a new code is on its way.');
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const header = <Header title="Forgot Password" onBack={() => router.back()} />;

  if (first.isError && !next) {
    return (
      <Screen header={header}>
        <ErrorState error={first.error} onRetry={() => void first.refetch()} />
      </Screen>
    );
  }
  if (!step) {
    return (
      <Screen header={header}>
        <LoadingState />
      </Screen>
    );
  }
  if (step.status === 'complete') {
    return (
      <Screen>
        <StatusPanel
          icon="circle-check"
          tone="success"
          title="Password changed"
          message="Your password has been reset. Sign in with your new password."
        >
          <Button
            label="Go to Sign In"
            leadingIcon="log-in"
            onPress={() => router.replace('/login')}
          />
        </StatusPanel>
      </Screen>
    );
  }

  const addConfirm = ownConfirm(step.fields);
  const firstPassword = step.fields.find((f) => f.kind === 'password');
  const [main, ...others] = step.actions;

  return (
    <Screen scroll header={header}>
      <View style={styles.form}>
        {step.title && <AppText variant="h1">{step.title}</AppText>}
        {step.messages.map((message) => (
          <AppText key={message} variant="bodyLarge" color="secondary">
            {message}
          </AppText>
        ))}

        {step.fields.map((field) => (
          <RecoveryInput
            key={field.id}
            field={field}
            value={valueFor(field)}
            onChange={(text) => setValues((v) => ({ ...v, [field.id]: text }))}
            error={fieldErrors[field.id]}
            repeat={field.kind === 'password' && field !== firstPassword}
            onSubmit={main ? () => void submit(main) : undefined}
          />
        ))}
        {addConfirm && (
          <Input
            label="Confirm New Password"
            required
            icon="lock"
            secure
            autoComplete="new-password"
            textContentType="newPassword"
            value={values[CONFIRM] ?? ''}
            onChangeText={(text) => setValues((v) => ({ ...v, [CONFIRM]: text }))}
            maxLength={LIMITS.passwordMax}
            error={fieldErrors[CONFIRM]}
          />
        )}

        {formError && (
          <AppText variant="body" color="danger" accessibilityLiveRegion="polite">
            {formError}
          </AppText>
        )}

        {notice && (
          <AppText variant="body" color="secondary" accessibilityLiveRegion="polite">
            {notice}
          </AppText>
        )}

        {main && <Button label={main.label} onPress={() => void submit(main)} loading={busy} />}
        {others.map((action) => (
          <Button
            key={action.label}
            label={action.label}
            variant="outline"
            leadingIcon={action.resend ? 'refresh-cw' : undefined}
            onPress={() => void submit(action)}
            disabled={busy}
          />
        ))}
        {/* The link version of the flow ends here: the reset continues from the emailed link. */}
        {!main && (
          <Button
            label="Back to Sign In"
            variant="outline"
            leadingIcon="log-in"
            onPress={() => router.replace('/login')}
          />
        )}
      </View>
    </Screen>
  );
}

function RecoveryInput({
  field,
  value,
  onChange,
  error,
  repeat = false,
  onSubmit,
}: {
  field: RecoveryField;
  value: string;
  onChange: (text: string) => void;
  error?: string;
  /** The second password box of a step, where the new password is typed again. */
  repeat?: boolean;
  onSubmit?: () => void;
}) {
  const common = { label: field.label, required: field.required, value, error };
  switch (field.kind) {
    case 'email':
      return (
        <Input
          {...common}
          icon="mail"
          placeholder="e.g. 2024cs086@stu.ucsc.cmb.ac.lk"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          onChangeText={onChange}
          onSubmitEditing={onSubmit}
        />
      );
    case 'code':
      return (
        <Input
          {...common}
          icon="key-round"
          placeholder="Code from the email"
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          onChangeText={onChange}
          onSubmitEditing={onSubmit}
        />
      );
    case 'password': {
      const input = (
        <Input
          {...common}
          icon="lock"
          secure
          placeholder={repeat ? 'Re-enter your password' : 'Create a new password'}
          autoComplete="new-password"
          textContentType="newPassword"
          maxLength={LIMITS.passwordMax}
          onChangeText={onChange}
        />
      );
      // The checklist goes under the new password, not under the box that repeats it.
      if (repeat) return input;
      return (
        <View style={styles.password}>
          {input}
          <PasswordRules password={value} />
        </View>
      );
    }
    default:
      return <Input {...common} onChangeText={onChange} onSubmitEditing={onSubmit} />;
  }
}

/** The typed value; spaces are trimmed except in passwords, where they are part of it. */
function valueOf(field: RecoveryField, values: Record<string, string>) {
  const value = values[field.id] ?? '';
  return field.kind === 'password' ? value : value.trim();
}

/** True when the step asks for the new password only once, so the app adds a confirm box. */
function ownConfirm(fields: RecoveryField[]) {
  return fields.filter((f) => f.kind === 'password').length === 1;
}

/** Checks before sending, so obvious mistakes don't cost a round trip (Asgardeo checks again). */
function validate(fields: RecoveryField[], values: Record<string, string>, addConfirm: boolean) {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (field.required && !valueOf(field, values)) {
      errors[field.id] = `Enter your ${field.label.toLowerCase()}`;
    }
  }

  // The first password box holds the new password; any other box (Asgardeo's or ours) repeats it.
  const [password, ...repeats] = fields.filter((f) => f.kind === 'password');
  if (!password || errors[password.id]) return errors;
  const value = valueOf(password, values);
  const broken = PASSWORD_RULES.find((rule) => !rule.test(value));
  if (broken) {
    errors[password.id] = broken.error;
    return errors;
  }
  const repeatIds = addConfirm ? [CONFIRM] : repeats.map((f) => f.id);
  for (const id of repeatIds) {
    if (!errors[id] && (values[id] ?? '') !== value) errors[id] = 'Passwords do not match';
  }
  return errors;
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  password: { gap: spacing.xs },
});
