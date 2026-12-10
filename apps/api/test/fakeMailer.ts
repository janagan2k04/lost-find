import type { Email, Mailer } from '../src/mail/mailer';

/** Records emails instead of sending them. Set `fail` to see how routes cope with a mail outage. */
export class FakeMailer implements Mailer {
  sent: Email[] = [];
  fail = false;

  async send(email: Email): Promise<void> {
    if (this.fail) throw new Error('mail service down');
    this.sent.push(email);
  }
}
