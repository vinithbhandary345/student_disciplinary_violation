// This is a mock email service. In a real application, you would integrate
// with an email provider like SendGrid, Mailgun, or AWS SES.

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({
  to,
  subject,
  html,
}: EmailOptions): Promise<void> {
  console.log('--- Sending Email ---');
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log('Body (HTML):');
  console.log(html);
  console.log('--- Email Sent (Mock) ---');
  // In a real implementation, this would throw an error on failure.
  return Promise.resolve();
}
