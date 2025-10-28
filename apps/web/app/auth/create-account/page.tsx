import { auth } from "auth";
import { CreateAccountForm } from "components/auth/signUp";
import { redirect } from "next/navigation";

/**
 * Render the create-account page or navigate authenticated, non-anonymous users to their account page.
 *
 * If a session exists and the user is not anonymous, this triggers a navigation to `/auth/account`.
 *
 * @returns The `CreateAccountForm` element when no eligible session is present; otherwise navigation is performed and no form is rendered.
 */
async function CreateAccountPage() {
  const session = await auth();
  if (session && !session.user.isAnonymous) {
    redirect("/auth/account");
  }
  return <CreateAccountForm />;
}

export default CreateAccountPage;
