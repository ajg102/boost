import { auth } from "auth";
import BootstrapAuth from "components/auth/bootstrap";
import { redirect } from "next/navigation";

type PageProps = {
  searchParams: Promise<{ redirectTo?: string }>;
};

export default async function BootstrapAuthPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const redirectTo = sp.redirectTo || "/";
  const session = await auth();
  if (session) {
    return redirect(redirectTo);
  }

  return <BootstrapAuth />;
}
