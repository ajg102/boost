import { getUserStats } from "app/actions/account/getUserStats";
import { auth } from "auth";
import { AccountDashboard } from "components/auth/account-dashboard";
import { isErr } from "models/error/utils";
import { redirect } from "next/navigation";

/**
 * Render the authenticated user's account page with stats and submission history.
 *
 * If there is no session, redirects to the bootstrap auth page with a return to /account.
 * If the session exists but the user is anonymous, redirects to the create-account page with a return to /account.
 *
 * @returns A React element containing the user's account dashboard.
 */
async function AccountPage() {
  const session = await auth();
  if (!session) {
    redirect("/auth/bootstrap?redirectTo=/account");
  }
  if (session.user.isAnonymous) {
    redirect("/auth/create-account?redirectTo=/account");
  }

  // Fetch user stats and submissions
  const statsResult = await getUserStats({});
  if (isErr(statsResult)) {
    // Handle error case - could show error page or fallback
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4">Account Dashboard</h1>
        <p className="text-red-600">Unable to load your submission data. Please try again later.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Your Account</h1>
      <AccountDashboard stats={statsResult.data} />
    </div>
  );
}

export default AccountPage;
