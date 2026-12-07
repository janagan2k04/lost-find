import { toRecoveryStep } from './passwordRecovery';

/** Responses as Asgardeo sends them for our organisation's recovery flow (trimmed). */
const enterUsername = {
  flowId: 'flow-1',
  flowType: 'PASSWORD_RECOVERY',
  flowStatus: 'INCOMPLETE',
  type: 'VIEW',
  data: {
    components: [
      { id: 't', type: 'TYPOGRAPHY', variant: 'H3', config: { text: 'Forgot Password?' } },
      {
        id: 'form',
        type: 'FORM',
        components: [
          {
            id: 'r',
            type: 'RICH_TEXT',
            config: {
              text: '<h5 class="x"><span>Enter your username to begin resetting your password.</span></h5>',
            },
          },
          {
            id: 'i',
            type: 'INPUT',
            variant: 'TEXT',
            config: {
              label: 'Username',
              required: true,
              identifier: 'http://wso2.org/claims/username',
            },
          },
          {
            id: 'b',
            actionId: 'button_ckci',
            type: 'BUTTON',
            variant: 'PRIMARY',
            config: { text: 'Send Reset Link' },
          },
        ],
      },
    ],
  },
};

const checkEmailLink = {
  flowId: 'flow-1',
  flowStatus: 'INCOMPLETE',
  type: 'VIEW',
  data: {
    components: [
      {
        id: 'r',
        type: 'RICH_TEXT',
        config: {
          text: '<h3><span>Check Your Email</span></h3><h5><br><span>An email with a password reset link has been sent.</span><br><a href="{{application.callbackOrAccessUrl}}"><b>Back to application</b></a></h5>',
        },
      },
    ],
    requiredParams: ['mlt'],
  },
};

describe('toRecoveryStep', () => {
  it('turns the first step into a title, a message, an email field and a button', () => {
    expect(toRecoveryStep(enterUsername)).toEqual({
      status: 'step',
      flowId: 'flow-1',
      title: 'Forgot Password?',
      messages: ['Enter your username to begin resetting your password.'],
      fields: [
        { id: 'http://wso2.org/claims/username', label: 'Username', kind: 'email', required: true },
      ],
      actions: [{ id: 'button_ckci', label: 'Send Reset Link', resend: false }],
      error: null,
    });
  });

  it('keeps the text of rich text but drops links to Asgardeo pages', () => {
    const step = toRecoveryStep(checkEmailLink);
    expect(step).toMatchObject({
      messages: ['Check Your Email', 'An email with a password reset link has been sent.'],
      fields: [],
      actions: [],
    });
  });

  it('reports why Asgardeo refused the last answer', () => {
    const refused = {
      ...enterUsername,
      data: {
        ...enterUsername.data,
        additionalData: { error: 'Username does not meet the required format.' },
      },
    };
    expect(toRecoveryStep(refused)).toMatchObject({
      error: 'Username does not meet the required format.',
    });
  });

  it('recognises code and password inputs', () => {
    const step = toRecoveryStep({
      flowId: 'flow-1',
      flowStatus: 'INCOMPLETE',
      type: 'VIEW',
      data: {
        components: [
          { type: 'INPUT', variant: 'OTP', config: { identifier: 'otp', label: 'Code' } },
          { type: 'INPUT', variant: 'PASSWORD', config: { identifier: 'password' } },
        ],
      },
    });
    expect(step).toMatchObject({
      fields: [
        { id: 'otp', kind: 'code' },
        { id: 'password', kind: 'password' },
      ],
    });
  });

  it('reads the live OTP step: a required code box, Continue and Resend', () => {
    const otpStep = {
      flowId: 'flow-1',
      flowStatus: 'INCOMPLETE',
      type: 'VIEW',
      data: {
        components: [
          { type: 'TYPOGRAPHY', variant: 'H3', config: { text: 'OTP Verification' } },
          {
            type: 'FORM',
            components: [
              {
                type: 'INPUT',
                variant: 'OTP',
                config: { identifier: 'otp', label: 'Enter the code sent to your email' },
              },
              {
                type: 'BUTTON',
                variant: 'PRIMARY',
                actionId: 'button_5slv',
                config: { text: 'Continue' },
              },
              { type: 'RESEND', actionId: 'button_5slv', config: { text: 'Resend OTP' } },
            ],
          },
        ],
        additionalData: { error: '{{otp.error.message}}' },
      },
    };
    expect(toRecoveryStep(otpStep)).toMatchObject({
      title: 'OTP Verification',
      fields: [{ id: 'otp', kind: 'code', required: true }],
      actions: [
        { id: 'button_5slv', label: 'Continue', resend: false },
        { id: 'button_5slv', label: 'Resend OTP', resend: true },
      ],
      // Asgardeo's untranslated message key is replaced with real words.
      error: 'The code is incorrect or has expired. Check it or resend it.',
    });
  });

  it('finishes on COMPLETE', () => {
    expect(toRecoveryStep({ flowId: 'flow-1', flowStatus: 'COMPLETE' })).toEqual({
      status: 'complete',
    });
  });

  it('refuses steps the app cannot show', () => {
    expect(() =>
      toRecoveryStep({ flowId: 'flow-1', flowStatus: 'INCOMPLETE', type: 'REDIRECTION' }),
    ).toThrow("Password reset can't continue");
  });
});
