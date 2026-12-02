import type { RecoveryAnswer, RecoveryStep } from '../types';

/**
 * The mock's Forgot Password flow, shaped like Asgardeo's recovery flow with Email OTP:
 * email → emailed code → new password. The code is always 123456. Like Asgardeo, the email
 * step continues for any address, so the screen never reveals which emails have accounts.
 */

export const MOCK_RECOVERY_CODE = '123456';

const steps = {
  email: {
    title: 'Forgot Password?',
    messages: ['Enter your university email. We will send you a code to reset your password.'],
    fields: [
      { id: 'http://wso2.org/claims/username', label: 'Email', kind: 'email', required: true },
    ],
    actions: [{ id: 'send-code', label: 'Send Code', resend: false }],
  },
  code: {
    title: 'Check Your Email',
    messages: ['Enter the code we sent to your email. (Mock: the code is 123456.)'],
    fields: [{ id: 'otp', label: 'Code', kind: 'code', required: true }],
    actions: [
      { id: 'verify-code', label: 'Verify', resend: false },
      { id: 'verify-code', label: 'Resend Code', resend: true },
    ],
  },
  password: {
    title: 'Set a New Password',
    messages: ['Choose a new password for your account.'],
    fields: [{ id: 'password', label: 'New Password', kind: 'password', required: true }],
    actions: [{ id: 'reset', label: 'Reset Password', resend: false }],
  },
} as const satisfies Record<
  string,
  Omit<Extract<RecoveryStep, { status: 'step' }>, 'status' | 'flowId' | 'error'>
>;

type StepName = keyof typeof steps;

function stepFor(name: StepName, error: string | null = null): RecoveryStep {
  const { title, messages, fields, actions } = steps[name];
  return {
    status: 'step',
    // The flow id carries the current step, so the mock keeps no state of its own.
    flowId: `mock-recovery-${name}`,
    title,
    messages: [...messages],
    fields: fields.map((f) => ({ ...f })),
    actions: actions.map((a) => ({ ...a })),
    error,
  };
}

export function startMockRecovery(): RecoveryStep {
  return stepFor('email');
}

export function continueMockRecovery({ flowId, inputs }: RecoveryAnswer): RecoveryStep {
  const current = flowId.replace('mock-recovery-', '') as StepName;
  switch (current) {
    case 'email':
      return stepFor('code');
    case 'code':
      // Like Asgardeo, a submission without a code is a resend: the same step again.
      if (!inputs.otp) return stepFor('code');
      return inputs.otp === MOCK_RECOVERY_CODE
        ? stepFor('password')
        : stepFor('code', 'The code is incorrect. Please try again.');
    case 'password':
      return { status: 'complete' };
    default:
      return stepFor('email', 'This reset has expired. Please start again.');
  }
}
