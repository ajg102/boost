import { auth } from "auth";
import { CreateAccountForm } from "components/auth/signUp";
import { redirect } from "next/navigation";

async function CreateAccountPage() {
  const session = await auth();
  if (session && !session.user.isAnonymous) {
    redirect("/auth/account");
  }
  return <CreateAccountForm />;
}

export default CreateAccountPage;
