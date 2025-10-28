import { auth } from "auth";
import { SignInForm } from "components/auth/signIn";
import { redirect } from "next/navigation";

/**
 * Renders the sign-in page or redirects authenticated users to their account.
 *
 * If a session exists and the user is not anonymous, performs a redirect to "/auth/account".
 *
 * @returns The SignInForm React element when no redirect is performed.
 */
async function SignInPage() {
  const session = await auth();
  if (session && !session.user.isAnonymous) {
    redirect("/auth/account");
  }
  return <SignInForm />;
}

export default SignInPage;
