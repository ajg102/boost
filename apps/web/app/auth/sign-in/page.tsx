import { auth } from "auth";
import { SignInForm } from "components/auth/signIn";
import { redirect } from "next/navigation";

async function SignInPage() {
  const session = await auth();
  if (session && !session.user.isAnonymous) {
    redirect("/auth/account");
  }
  return <SignInForm />;
}

export default SignInPage;
