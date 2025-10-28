import { formatDistanceToNow } from "date-fns";
import MagicLinkEmail from "emails/magic-link-signin";
import { EmailProviderSendVerificationRequestParams } from "next-auth/providers/email";
import { Resend } from "resend";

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
