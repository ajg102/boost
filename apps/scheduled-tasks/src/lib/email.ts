import { logger } from "@boost/logger";
import { Resend } from "resend";

export interface SendEmailParams {
  to: string[];
  subject: string;
  text: string;
  html?: string;
  resendApiKey: string;
  from?: string;
}

const DEFAULT_FROM = "noreply@getboost.tech";

export async function sendEmail({ to, subject, text, html, resendApiKey, from }: SendEmailParams) {
  if (!resendApiKey) {
    logger.warn({
      message: "Skipping email send because RESEND_API_KEY is not configured",
      subject,
    });
    return { skipped: true } as const;
  }

  if (!to.length) {
    logger.warn({ message: "Skipping email send because no recipients were configured", subject });
    return { skipped: true } as const;
  }

  const resend = new Resend(resendApiKey);
  await resend.emails.send({
    from: from ?? DEFAULT_FROM,
    to,
    subject,
    text,
    html,
  });

  logger.info({ message: "Sent notification email", subject, recipients: to });
  return { skipped: false } as const;
}
