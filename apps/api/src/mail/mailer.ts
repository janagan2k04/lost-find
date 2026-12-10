/**
 * Sends our own emails (registration approved / rejected). Verification and password-reset
 * emails are Asgardeo's and never pass through here. Routes depend on the `Mailer` interface,
 * so tests record emails instead of sending them.
 */

export interface Email {
  to: { email: string; name: string };
  subject: string;
  text: string;
  html: string;
}

export interface Mailer {
  send(email: Email): Promise<void>;
}

/** Brevo's transactional email API. The key lives only in the API's environment. */
export function brevoMailer(options: {
  apiKey: string;
  from: { email: string; name: string };
  fetch?: typeof fetch;
}): Mailer {
  const doFetch = options.fetch ?? fetch;
  return {
    async send(email) {
      const res = await doFetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'api-key': options.apiKey,
        },
        body: JSON.stringify({
          sender: options.from,
          to: [email.to],
          subject: email.subject,
          textContent: email.text,
          htmlContent: email.html,
        }),
      });
      if (!res.ok) {
        const detail = await res.text().catch(() => '');
        throw new Error(`Brevo send failed (${res.status}): ${detail}`);
      }
    },
  };
}

/**
 * Used while no email service is configured: logs who would have been emailed and about what,
 * so approving and rejecting still work in development.
 */
export const logMailer: Mailer = {
  async send(email) {
    console.info(`[mail not configured] "${email.subject}" to ${email.to.email}`);
  },
};

/**
 * Sends without letting a mail failure undo the action that triggered it: the approval or
 * rejection is already saved, and the student also gets an in-app notification.
 */
export async function sendQuietly(mailer: Mailer, email: Email): Promise<void> {
  try {
    await mailer.send(email);
  } catch (e) {
    console.error(e);
  }
}
