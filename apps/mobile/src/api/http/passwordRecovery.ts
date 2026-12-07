import { ApiError, type RecoveryAnswer, type RecoveryField, type RecoveryStep } from '../types';
import { asgardeoUrls } from './config';

/**
 * Forgot Password through Asgardeo's Flow Execution API, so the whole reset happens in the app.
 * The steps come from the recovery flow built in the Asgardeo console (with Email OTP: email →
 * emailed code → new password). Each response describes a screen as components; this file
 * turns them into a RecoveryStep that our own screen draws with the app's components.
 */

type FlowComponent = {
  type: string;
  variant?: string;
  actionId?: string;
  config?: {
    text?: string;
    label?: string;
    placeholder?: string;
    identifier?: string;
    required?: boolean;
  };
  components?: FlowComponent[];
};

type FlowResponse = {
  flowId?: string;
  flowStatus?: string;
  type?: string;
  data?: { components?: FlowComponent[]; additionalData?: { error?: string } };
  // Error responses, e.g. an expired flow.
  description?: string;
};

export function startPasswordRecovery(): Promise<RecoveryStep> {
  return execute({ flowType: 'PASSWORD_RECOVERY' });
}

export function continuePasswordRecovery(answer: RecoveryAnswer): Promise<RecoveryStep> {
  return execute(answer);
}

async function execute(body: object): Promise<RecoveryStep> {
  let response: Response;
  try {
    response = await fetch(asgardeoUrls().flowExecution, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'You are offline.');
  }
  const json = (await response.json().catch(() => ({}))) as FlowResponse;
  if (!response.ok) {
    // Most often the flow expired while the user was reading their email.
    throw new ApiError(
      response.status,
      'SERVER_ERROR',
      json.description ?? 'Password reset failed. Please start again.',
    );
  }
  return toRecoveryStep(json);
}

/** Simplifies one Flow Execution response. Exported for tests. */
export function toRecoveryStep(json: FlowResponse): RecoveryStep {
  if (json.flowStatus === 'COMPLETE') return { status: 'complete' };
  if (!json.flowId || json.type !== 'VIEW') {
    // e.g. a REDIRECTION step (social login), which this flow should never contain.
    throw new ApiError(
      0,
      'SERVER_ERROR',
      "Password reset can't continue. Please contact an admin.",
    );
  }

  const step = {
    status: 'step' as const,
    flowId: json.flowId,
    title: null as string | null,
    messages: [] as string[],
    fields: [] as RecoveryField[],
    actions: [] as { id: string; label: string; resend: boolean }[],
    error: readableError(json.data?.additionalData?.error),
  };

  // Components can be nested (a FORM holds the inputs and buttons), so walk them in order.
  const visit = (component: FlowComponent) => {
    const { config = {} } = component;
    switch (component.type) {
      case 'TYPOGRAPHY':
        if (!step.title && component.variant?.startsWith('H')) step.title = config.text ?? null;
        else if (config.text) step.messages.push(config.text);
        break;
      case 'RICH_TEXT':
        step.messages.push(...textLines(config.text ?? ''));
        break;
      case 'INPUT':
        if (config.identifier) {
          step.fields.push({
            id: config.identifier,
            label: config.label || config.placeholder || 'Value',
            kind: fieldKind(component.variant, config.identifier),
            // Asgardeo marks its code box optional, but the step can't continue without it.
            required: !!config.required || component.variant === 'OTP',
          });
        }
        break;
      case 'BUTTON':
      case 'RESEND':
        if (component.actionId) {
          step.actions.push({
            id: component.actionId,
            label: config.text || 'Continue',
            resend: component.type === 'RESEND',
          });
        }
        break;
    }
    component.components?.forEach(visit);
  };
  json.data?.components?.forEach(visit);
  return step;
}

/**
 * Asgardeo sometimes sends an untranslated message key such as `{{otp.error.message}}` instead
 * of text. Those get our own wording; real sentences are shown as they are.
 */
function readableError(error: string | undefined): string | null {
  if (!error) return null;
  if (!/^\{\{.*\}\}$/.test(error.trim())) return error;
  if (/otp|code/i.test(error))
    return 'The code is incorrect or has expired. Check it or resend it.';
  return 'Please check what you entered and try again.';
}

function fieldKind(variant = '', identifier: string): RecoveryField['kind'] {
  if (variant === 'PASSWORD') return 'password';
  if (variant === 'OTP' || /otp|code/i.test(identifier)) return 'code';
  if (variant === 'EMAIL' || /username|email/i.test(identifier)) return 'email';
  return 'text';
}

/**
 * Asgardeo's rich text is HTML. Keeps the words, one entry per paragraph, and drops links:
 * they point at Asgardeo's web pages (e.g. "Back to application"), not at app screens.
 */
function textLines(html: string): string[] {
  return html
    .replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, '')
    .replace(/<br\s*\/?>|<\/(h\d|p|div)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}
