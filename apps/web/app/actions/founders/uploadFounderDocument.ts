"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { FounderDocumentInitializer } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const schema = z.object({
  tenantSlug: z.string(),
  founderProfileId: z.string(),
  document: z.object({
    name: z.string(),
    s3_key: z.string(),
    mime_type: z.string(),
    size_bytes: z.string(),
    md5_hash: z.string().nullable().optional(),
    document_type: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    tags_json: z.any().optional(),
  }),
});

export async function uploadFounderDocument(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantSlug, founderProfileId, document } = schema.parse(input);
      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }

      const db = knex();
      const dao = initDao(db);
      const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      const openfga = new OpenFgaDao();
      const canEdit = await openfga.check({
        user: user(session.user.id),
        relation: "editor",
        object: obj("tenant", tenant.id),
      });
      if (!canEdit) {
        return AppError.unauthorized("You do not have permission to upload documents");
      }

      // Verify founder profile exists and belongs to tenant
      const profile = await db("founder_profile")
        .where("id", founderProfileId)
        .where("tenant_id", tenant.id)
        .first();

      if (!profile) {
        return AppError.notFound("Founder profile not found");
      }

      const initializer: FounderDocumentInitializer = {
        tenant_id: tenant.id,
        founder_profile_id: founderProfileId as any,
        uploaded_by_user_id: session.user.id as any,
        name: document.name,
        s3_key: document.s3_key,
        mime_type: document.mime_type,
        size_bytes: document.size_bytes,
        md5_hash: document.md5_hash ?? null,
        document_type: document.document_type ?? null,
        description: document.description ?? null,
        tags_json: document.tags_json ?? [],
      };

      const [newDocument] = await db("founder_document").insert(initializer).returning("*");

      revalidatePath(`/t/${tenantSlug}/dashboard/users/${profile.user_id}`);

      return { document: newDocument };
    },
    {
      params: input,
      metricName: "action.founders.uploadDocument",
      session,
    }
  );
}
