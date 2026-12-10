import type { Email } from './mailer';

type Recipient = { email: string; fullName: string };

/** Escapes text placed inside the HTML version of an email. */
const escape = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Builds both versions of an email from plain paragraphs, so they always say the same thing. */
function email(to: Recipient, subject: string, paragraphs: string[]): Email {
  const greeting = `Hi ${to.fullName},`;
  const signOff = 'Lost Find, University of Colombo';
  return {
    to: { email: to.email, name: to.fullName },
    subject,
    text: [greeting, ...paragraphs, signOff].join('\n\n'),
    html: [greeting, ...paragraphs, signOff].map((p) => `<p>${escape(p)}</p>`).join('\n'),
  };
}

export const approvedEmail = (to: Recipient): Email =>
  email(to, 'Your Lost Find account is approved', [
    'Your registration has been approved by your faculty admin.',
    'You can now sign in to the Lost Find app with your University email and password.',
  ]);

export const rejectedEmail = (to: Recipient): Email =>
  email(to, 'Your Lost Find registration was not approved', [
    'Your registration was not approved by your faculty admin.',
    'If you think this was a mistake, check the details you entered and register again with the same University email.',
  ]);
