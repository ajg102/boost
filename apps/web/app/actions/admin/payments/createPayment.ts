"use server";

import { initDao, knex, TenantId } from "@boost/db";
import { dateStringToDate, dateStringToDateOptional } from "lib/date-utils";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";
import { z } from "zod";

const createPaymentSchema = z
  .object({
    tenant_id: z.uuid(),
    plan: z.enum(["free", "pilot", "paid", "enterprise"]),
    state: z.enum(["active", "suspended"]),
    subscription_id: z.string().optional().nullable(),
    payment_provider: z.string().optional().nullable(),
    billing_email: z.email().optional().nullable(),
    payment_status: z
      .enum(["active", "past_due", "canceled", "trialing", "unpaid", "incomplete"])
      .optional()
      .nullable(),
    current_period_start: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .nullable(),
    current_period_end: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .nullable(),
    canceled_at: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .nullable(),
    trial_end: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .nullable(),
    valid_from: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  })
  .refine(
    (data) => {
      // If both dates are provided, ensure end is after or equal to start
      if (data.current_period_start && data.current_period_end) {
        const [startYear, startMonth, startDay] = data.current_period_start.split("-").map(Number);
        const [endYear, endMonth, endDay] = data.current_period_end.split("-").map(Number);
        const startDate = new Date(startYear, startMonth - 1, startDay);
        const endDate = new Date(endYear, endMonth - 1, endDay);
        return endDate >= startDate;
      }
      return true;
    },
    {
      message: "End date must be after or equal to start date",
      path: ["current_period_end"],
    }
  );

type CreatePaymentInput = z.infer<typeof createPaymentSchema>;

/**
 * Create a new payment record for a tenant with SCD2 logic
 */
export async function createPayment(input: CreatePaymentInput) {
  const maybeAdminSession = await getAdminSession();
  return safeAction(
    async () => {
      if (maybeAdminSession instanceof AppError) {
        redirect("/admin/login");
      }

      const db = knex();

      // Validate input with Zod schema
      let validatedInput: CreatePaymentInput;
      try {
        validatedInput = createPaymentSchema.parse(input);
      } catch (error) {
        if (error instanceof z.ZodError) {
          return AppError.fromZod(error);
        }
        throw error;
      }

      const result = await db.transaction(async (trx) => {
        const dao = initDao(trx);

        const tenant = await dao.tenant.getTenantById(validatedInput.tenant_id);
        if (!tenant) return AppError.notFound("Tenant not found");

        const payment = await dao.tenant.createPayment(
          {
            tenant_id: validatedInput.tenant_id as TenantId,
            plan: validatedInput.plan,
            state: validatedInput.state,
            subscription_id: validatedInput.subscription_id ?? null,
            payment_provider: validatedInput.payment_provider ?? null,
            billing_email: validatedInput.billing_email ?? null,
            payment_status: validatedInput.payment_status ?? null,
            current_period_start: dateStringToDate(validatedInput.current_period_start),
            current_period_end: dateStringToDate(validatedInput.current_period_end),
            canceled_at: dateStringToDate(validatedInput.canceled_at),
            trial_end: dateStringToDate(validatedInput.trial_end),
            valid_from: dateStringToDateOptional(validatedInput.valid_from),
          },
          trx
        );

        return payment;
      });

      if (result instanceof AppError) return result;
      revalidatePath(`/admin`, "layout");
      revalidatePath(`/admin/payments`);
      return result;
    },
    {
      params: input,
      metricName: "action.admin.createPayment",
      session: maybeAdminSession instanceof AppError ? null : maybeAdminSession,
    }
  );
}
