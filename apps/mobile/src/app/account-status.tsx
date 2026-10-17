import type { AccountBlockCode } from '@lostfind/shared';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Button, LoadingState, Screen, StatusPanel, type IconName } from '@/components';
import { useSession, useSignOut } from '@/queries';

/** What each blocked state says. */
const states: Record<
  AccountBlockCode,
  { icon: IconName; tone: 'warning' | 'danger' | 'info'; title: string; message: string }
> = {
  PENDING_APPROVAL: {
    icon: 'hourglass',
    tone: 'warning',
    title: 'Waiting for approval',
    message:
      'Your email is verified. An admin from your faculty will now check your registration. We will email you as soon as it is approved.',
  },
  REJECTED: {
    icon: 'user-x',
    tone: 'danger',
    title: 'Registration rejected',
    message:
      'Your registration was not approved. Check the email we sent you, then register again with the same University email if you think this was a mistake.',
  },
  NOT_REGISTERED: {
    icon: 'user-plus',
    tone: 'info',
    title: 'No Lost Find account',
    message:
      'You signed in, but this account has not registered for Lost Find. Register first, then sign in again.',
  },
};

/**
 * `/account-status` — shown after sign-in when GET /me says the account can't use the app yet
 * The state comes from the session itself, so the
 * screen moves on by itself once an admin approves the account and "Check again" is pressed.
 */
export default function AccountStatus() {
  const session = useSession();
  const signOut = useSignOut();
  const [leaving, setLeaving] = useState(false);

  if (session.status === 'loading') {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }
  // Approved meanwhile, signed out, or a network error: the gate on `/` handles each of those.
  if (session.status !== 'blocked') return <Redirect href="/" />;

  const state = states[session.code];
  const canRegister = session.code !== 'PENDING_APPROVAL';

  /** Rejected / not registered: sign out of this Asgardeo session and open Register. */
  const registerAgain = async () => {
    setLeaving(true);
    await signOut();
    router.push('/register');
  };

  return (
    <Screen>
      <StatusPanel icon={state.icon} tone={state.tone} title={state.title} message={state.message}>
        {canRegister ? (
          <Button label="Register" leadingIcon="user" onPress={registerAgain} loading={leaving} />
        ) : (
          <Button label="Check again" leadingIcon="refresh-cw" onPress={session.refetch} />
        )}
        <Button
          label="Log Out"
          variant="outline"
          leadingIcon="log-out"
          onPress={signOut}
          disabled={leaving}
        />
      </StatusPanel>
    </Screen>
  );
}
