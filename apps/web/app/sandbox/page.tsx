import { appEnvSchema } from "@boost/config/web";
import { knex, Tenant } from "@boost/db";
import { auth } from "auth";
import { notFound } from "next/navigation";

/**
 * Renders a sandbox page that displays the current server session as formatted JSON and is restricted to the local environment.
 *
 * If the application environment is not "local", this page triggers a 404 response.
 *
 * @returns A JSX element containing the JSON-formatted session object.
 */
async function SandboxPage() {
  if (appEnvSchema.APP_ENV !== "local") notFound();
  const session = await auth();
  const db = knex();
  const tenants = await db<Tenant>("tenant").select("*");
  return <div>{JSON.stringify(tenants, null, 2)}</div>;
}

export default SandboxPage;
