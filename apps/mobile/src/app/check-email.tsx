import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { api } from '@/api';
import { AppText, Button, Screen, StatusPanel } from '@/components';
import { errorMessage } from '@/utils/errors';

/** Seconds before "Resend link" can be pressed again. The API rate-limits it as well. */
const RESEND_COOLDOWN = 60;

/**
 * `/check-email?email=…` — shown after Register.
 * Asgardeo has emailed the verification link. After clicking it the student signs in and
 * waits for their faculty admin's approval.
 */
export default function CheckEmail() {
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const [cooldown, setCooldown] = useState(0);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);

  // Count the cooldown down once a second.
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const resend = async () => {
    setSending(true);
    setNotice(null);
    try {
      // Always the same answer, whether or not the address is registered.
      await api.auth.resendVerification(email);
      setNotice({
        text: 'If the address is waiting for verification, a new link is on its way.',
        error: false,
      });
      setCooldown(RESEND_COOLDOWN);
    } catch (e) {
      setNotice({ text: errorMessage(e), error: true });
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen>
      <StatusPanel
        icon="mail-check"
        title="Check your email"
        message={
          <>
            We sent a verification link to{' '}
            <AppText variant="labelLarge">{email || 'your University email'}</AppText>. Click it to
            verify your address, then sign in. An admin from your faculty will then approve your
            account.
          </>
        }
      >
        <Button
          label="Go to Sign In"
          leadingIcon="log-in"
          onPress={() => router.replace('/login')}
        />
        <Button
          label={cooldown > 0 ? `Resend link in ${cooldown}s` : 'Resend link'}
          variant="outline"
          leadingIcon="refresh-cw"
          onPress={resend}
          loading={sending}
          disabled={cooldown > 0 || !email}
        />
        {notice && (
          <AppText
            variant="body"
            color={notice.error ? 'danger' : 'secondary'}
            align="center"
            accessibilityLiveRegion="polite"
          >
            {notice.text}
          </AppText>
        )}
        <AppText variant="helper" color="secondary" align="center">
          Can&apos;t find it? Check your spam or junk folder.
        </AppText>
      </StatusPanel>
    </Screen>
  );
}
