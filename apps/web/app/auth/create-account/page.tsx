import { auth } from "auth";
import { CreateAccountForm } from "components/auth/signUp";
import { redirect } from "next/navigation";

/**
 * Render the create-account page or redirect authenticated, non-anonymous users to their account page.
 *
 * If a session exists and the user is not anonymous, performs a redirect to `/auth/account`.
 *
 * @returns The `CreateAccountForm` element when no authenticated, non-anonymous session exists; if such a session exists a redirect to `/auth/account` is performed.
 */
async function CreateAccountPage() {
  const session = await auth();
  if (session && !session.user.isAnonymous) {
    redirect("/auth/account");
  }
  return <CreateAccountForm />;
}

export default CreateAccountPage;