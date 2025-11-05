"use server";

import { knex } from "@boost/db";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { z } from "zod";

// Form validation schema
const createAccountSchema = z.object({
  email: z.email("Please enter a valid email address"),
  firstName: z
    .string()
    .min(1, "First name is required")
    .min(2, "First name must be at least 2 characters")
    .max(50, "First name must be fewer than 50 characters"),
  lastName: z
    .string()
    .min(1, "Last name is required")
    .min(2, "Last name must be at least 2 characters")
    .max(50, "Last name must be fewer than 50 characters"),
});

type CreateAccountFormData = z.infer<typeof createAccountSchema>;

/**
 * Create or finalize a user account from sign-up form data, handling both anonymous-to-verified conversion and attempts by already-verified users.
 *
 * @param input - Form data containing `email`, `firstName`, and `lastName` used to create or validate the account
 * @returns On success, an object with `success: true`, the `user` record, and a human-facing `message`; on failure, an `AppError` describing the issue (e.g., unauthorized, conflict, forbidden, or internal)
 */
export async function signUp(input: CreateAccountFormData) {
  const session = await auth();
  return safeAction(
    async () => {
      const validatedInput = createAccountSchema.parse(input);

      if (!session) {
        return AppError.unauthorized();
      }

      const { email, firstName, lastName } = validatedInput;
      const fullName = `${firstName} ${lastName}`;
      const db = knex();
      // Handle anonymous user signup (happy path)
      if (session.user.isAnonymous) {
        // Check if email already exists
        const existingUser = await db("user")
          .where("email", email)
          .where("is_anonymous", false)
          .first();

        if (existingUser) {
          return AppError.conflict("Unable to create account. Please try signing in instead.", {
            safeMessage: "Unable to create account. Please try signing in instead.",
            details: { email },
          });
        }

        // Update the anonymous user to become a verified user
        const [updatedUser] = await db("user")
          .where("id", session.user.id)
          .update({
            email,
            first_name: firstName,
            last_name: lastName,
            name: fullName,
            is_anonymous: false,
            updated_at: db.fn.now(),
          })
          .returning("*");

        return {
          success: true,
          user: updatedUser,
          message: "Account created successfully!",
        };
      }

      // Handle verified user attempting to sign up again
      if (!session.user.isAnonymous) {
        // Fetch the full user data to access first_name and last_name
        const currentUser = await db("user").where("id", session.user.id).first();

        if (!currentUser) {
          return AppError.unauthorized("User not found");
        }

        // Check if they're trying to use the same email and name
        if (
          currentUser.email === email &&
          currentUser.first_name === firstName &&
          currentUser.last_name === lastName
        ) {
          return {
            success: true,
            user: currentUser,
            message: "You already have an account with these details.",
          };
        }

        // Different email or name - potential security concern
        return AppError.forbidden(
          "You already have an account. If you need to update your information, please contact support.",
          {
            safeMessage:
              "You already have an account. If you need to update your information, please contact support.",
            details: {
              currentEmail: currentUser.email,
              attemptedEmail: email,
              currentName: `${currentUser.first_name} ${currentUser.last_name}`,
              attemptedName: fullName,
            },
          }
        );
      }

      // This should never happen given the constraints above
      return AppError.internal("Unexpected error during signup");
    },
    {
      params: input,
      metricName: "action.auth.signUp",
      session,
    }
  );
}
