import { formatDistanceToNow } from "date-fns";
import MagicLinkEmail from "emails/magic-link-signin";
import { EmailProviderSendVerificationRequestParams } from "next-auth/providers/email";
import { Resend } from "resend";

/**
 * Sends a sign-in (magic link) email to the given identifier.
 *
 * @param params - Parameters for sending the verification email.
 * @param params.identifier - Recipient email address.
 * @param params.url - The sign-in link included in the email.
 * @param params.expires - Expiration time used to compute a human-readable expiry message.
 * @throws Error when sending the email fails.
 */
export async function sendVerificationRequest(params: EmailProviderSendVerificationRequestParams) {
  const { identifier, url, provider, theme, expires, token } = params;
  const { host } = new URL(url);

  // Create relative time string using date-fns
  const expiresIn = formatDistanceToNow(expires, { addSuffix: true });

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: "noreply@getboost.tech",
      to: [identifier],
      subject: "Your Boost Sign-In Link",
      react: MagicLinkEmail({ signInUrl: url, expiresIn }),
      text: `Sign in to Boost: ${url} (${expiresIn})`,
    });
    if (error) {
      console.error("Failed to send magic link email:", error);
      // Record failure for email sending error
    }
  } catch (error) {
    throw new Error("Failed to send the verification Email.");
  }
}