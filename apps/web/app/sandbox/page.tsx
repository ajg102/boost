import { appEnvSchema } from "@boost/config/web";
import { knex, Tenant } from "@boost/db";
import { auth } from "auth";
import { notFound } from "next/navigation";

/**
 * Renders a sandbox page restricted to the local environment that displays all tenants as formatted JSON.
 *
 * If the application environment is not "local", the page responds with a 404.
 *
 * @returns A JSX element containing the JSON-formatted array of tenants.
 */
async function SandboxPage() {
  if (appEnvSchema.APP_ENV !== "local") notFound();
  const session = await auth();
  const db = knex();
  const tenants = await db<Tenant>("tenant").select("*");
  return <div>{JSON.stringify(tenants, null, 2)}</div>;
}

export default SandboxPage;