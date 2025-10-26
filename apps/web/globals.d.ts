import { DefaultSession, DefaultUser } from "next-auth";

declare module "next-auth" {
  /**
   * Extends the built-in session types with your DB-backed fields.
   * Note: these extra fields appear at runtime only if you set them in `session()` callback.
   */
  interface Session extends DefaultSession {
    user: DefaultSession["user"] & {
      isAnonymous: boolean;
      id: string;
      isAdmin?: boolean;
    };
    lastSeenAt: Date;
    id: string;
  }

  /**
   * Extends the built-in user type with your DB columns.
   */
  interface User extends DefaultUser {
    isAnonymous: boolean;
    isAdmin?: boolean;
  }
}

declare module "next-auth/adapters" {
  interface AdapterSession {
    lastSeenAt: Date;
    id: string;
  }
}
