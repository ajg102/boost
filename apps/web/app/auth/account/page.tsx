import { auth } from "auth";
import { redirect } from "next/navigation";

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
