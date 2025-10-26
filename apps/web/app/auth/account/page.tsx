import { auth } from "auth";
import { redirect } from "next/navigation";

/**
 * Render the authenticated user's account page or redirect to the appropriate onboarding flow.
 *
 * If there is no session, redirects to the bootstrap auth page with a return to /account.
 * If the session exists but the user is anonymous, redirects to the create-account page with a return to /account.
 *
 * @returns A React element containing the user's session object serialized as JSON with 2-space indentation.
 */
async function AccountPage() {
  const session = await auth();
  if (!session) {
    redirect("/auth/bootstrap?redirectTo=/account");
  }
  if (session.user.isAnonymous) {
    redirect("/auth/create-account?redirectTo=/account");
  }
  return <div>{JSON.stringify(session, null, 2)}</div>;
}

export default AccountPage;