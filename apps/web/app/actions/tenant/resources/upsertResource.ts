"use server";

import { initDao, knex, TenantResource } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { TenantResourceId, UserId } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { v4 as uuidv4 } from "uuid";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  id: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  description: z.string().nullable().optional(),
  tags: z.array(z.string()).optional().default([]),
  type: z.enum(["template", "video", "article", "course", "tool", "document", "other"]),
  s3_key: z.string().nullable().optional(),
  s3_url: z.string().nullable().optional(),
  file_name: z.string().nullable().optional(),
  mime_type: z.string().nullable().optional(),
  file_size_bytes: z.string().nullable().optional(),
  external_url: z
    .url("Invalid URL")
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
  is_public: z.boolean().optional().default(false),
  is_featured: z.boolean().optional().default(false),
  is_archived: z.boolean().optional().default(false),
});

/**
 * Creates or updates a tenant resource using upsert with onConflict merge.
 * Requires editor permissions on the tenant.
 * If id is provided, updates the existing resource; otherwise creates a new one.
 */
export async function upsertResource(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const validated = schema.parse(input);

      const resourceId = validated.id || uuidv4();

      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }

      const db = knex();
      const dao = initDao(db);
      const tenant = await dao.tenant.getTenantBySlug(validated.tenantSlug);

      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      const openfga = new OpenFgaDao();
      const isEditor = await openfga.check({
        user: user(session.user.id),
        relation: "editor",
        object: obj("tenant", tenant.id),
      });

      if (!isEditor) {
        return AppError.forbidden("Forbidden - editor access required");
      }

      // Ensure either file or external URL is provided
      if (!validated.s3_key && !validated.external_url) {
        return AppError.badRequest("Either a file or external URL must be provided");
      }

      // Security check: when updating an existing resource, verify it belongs to the tenant
      if (validated.id) {
        const existingResource = await db<TenantResource>("tenant_resource")
          .where("id", validated.id)
          .first();

        if (!existingResource) {
          return AppError.notFound("Resource not found");
        }

        if (existingResource.tenant_id !== tenant.id) {
          return AppError.forbidden("Forbidden - resource belongs to a different tenant");
        }
      }

      const now = new Date();
      const userId = session.user.id as UserId;

      // Build the complete resource object - always receive the whole object
      const resourceData = {
        tenant_id: tenant.id,
        title: validated.title,
        description: validated.description ?? null,
        tags: validated.tags ?? [],
        type: validated.type,
        s3_key: validated.s3_key ?? null,
        s3_url: validated.s3_key
          ? `/api/tenant/${validated.tenantSlug}/resources/${resourceId}/download`
          : null,
        file_name: validated.file_name ?? null,
        mime_type: validated.mime_type ?? null,
        file_size_bytes: validated.file_size_bytes ?? null,
        external_url: validated.external_url ?? null,
        is_public: validated.is_public ?? false,
        is_featured: validated.is_featured ?? false,
        is_archived: validated.is_archived ?? false,
      };

      // Always use insert with onConflict merge
      // For new resources (no id): insert succeeds with created fields
      // For existing resources (with id): conflict triggers, merge updates with updated fields
      const insertData = {
        ...resourceData,
        id: resourceId as TenantResourceId,
        created_by_user_id: userId,
        created_at: now,
        updated_at: now,
      };

      let query = db<TenantResource>("tenant_resource").insert(insertData);

      // Only apply onConflict if id is provided (for updates)
      if (validated.id) {
        // Build merge data that omits tenant_id to prevent cross-tenant hijacking
        // Include updated_by_user_id and updated_at for proper audit trail
        const { tenant_id: _, ...mergeData } = resourceData;
        query = query.onConflict("id").merge({
          ...mergeData,
          updated_by_user_id: userId,
          updated_at: now,
        });
      }

      const [resource] = await query.returning("*");

      revalidatePath(`/t/${validated.tenantSlug}/dashboard/resources`);

      return { resource };
    },
    {
      params: input,
      metricName: "action.tenant.resources.upsert",
      session,
    }
  );
}
