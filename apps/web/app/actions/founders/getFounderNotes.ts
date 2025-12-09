"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import type { FounderNote } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { unstable_cache } from "next/cache";
import { z } from "zod";

const schema = z.object({
  tenantId: z.string(),
  founderProfileId: z.string(),
});

export async function getFounderNotes(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantId, founderProfileId } = schema.parse(input);
      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }

      const db = knex();
      const dao = initDao(db);
      const tenant = await dao.tenant.getTenantById(tenantId);
      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      const openfga = new OpenFgaDao();
      const canView = await openfga.check({
        user: user(session.user.id),
        relation: "viewer",
        object: obj("tenant", tenant.id),
      });
      if (!canView) {
        return AppError.unauthorized("Unauthorized");
      }

      // Verify founder profile exists and belongs to tenant
      const profile = await db("founder_profile")
        .where("id", founderProfileId)
        .where("tenant_id", tenantId)
        .first();

      if (!profile) {
        return AppError.notFound("Founder profile not found");
      }

      const cacheKey = `founder-notes-${founderProfileId}`;

      const getCachedNotes = unstable_cache(
        async () => {
          return await db<FounderNote>("founder_note")
            .select(
              "founder_note.*",
              "user.name as created_by_user_name",
              "user.email as created_by_user_email"
            )
            .leftJoin("user", "founder_note.created_by_user_id", "user.id")
            .where("founder_note.founder_profile_id", founderProfileId)
            .where("founder_note.tenant_id", tenantId)
            .orderBy("founder_note.created_at", "desc");
        },
        [cacheKey],
        {
          tags: [`founder-notes-${founderProfileId}`, `founder-notes-tenant-${tenantId}`],
          revalidate: 60,
        }
      );

      const notes = await getCachedNotes();

      return notes.map((note) => ({
        id: note.id,
        founder_profile_id: note.founder_profile_id,
        tenant_id: note.tenant_id,
        created_by_user_id: note.created_by_user_id,
        created_by_user_name: note.created_by_user_name,
        created_by_user_email: note.created_by_user_email,
        content_json: note.content_json,
        plain_text: note.plain_text,
        mentions_json: note.mentions_json || [],
        attachments_json: note.attachments_json || [],
        parent_note_id: note.parent_note_id,
        root_note_id: note.root_note_id,
        depth: note.depth,
        note_type: note.note_type,
        tags_json: note.tags_json || [],
        created_at: note.created_at,
        updated_at: note.updated_at,
      }));
    },
    {
      params: input,
      metricName: "action.founders.getNotes",
      session,
    }
  );
}
