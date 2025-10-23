import { appEnvSchema } from "@boost/config/web";
import { auth } from "auth";
import { notFound } from "next/navigation";

async function SandboxPage() {
  if (appEnvSchema.APP_ENV !== "local") notFound();
  const session = await auth();
  return <div>{JSON.stringify(session, null, 2)}</div>;
}

export default SandboxPage;
