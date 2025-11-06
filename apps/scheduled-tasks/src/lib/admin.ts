import { knex } from "@boost/db";

/**
 * Retrieves all admin user email addresses from the database.
 * Admin users are stored in the admin_user table and linked to the user table via user_id.
 *
 * @returns Array of admin email addresses
 */
export async function getAdminEmails(): Promise<string[]> {
  const db = knex();
  const admins = await db("admin_user")
    .join("user", "admin_user.user_id", "user.id")
    .select("user.email")
    .whereNotNull("user.email");

  return admins.map((admin) => admin.email).filter((email): email is string => !!email);
}
