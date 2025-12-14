"use server";

import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

const schema = z.object({
  tenantId: z.string(),
  founderProfileId: z.string(),
  contentJson: z.any(),
  plainText: z.string(),
  attachments: z
    .array(
      z.object({
        s3Key: z.string(),
        md5Hash: z.string(),
        name: z.string(),
        mime: z.string(),
        size: z.number(),
      })
    )
    .default([]),
  parentNoteId: z.string().nullable().optional(),
});

export async function createFounderNote(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantId, founderProfileId, contentJson, plainText, attachments, parentNoteId } =
        schema.parse(input);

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
      const canEdit = await openfga.check({
        user: user(session.user.id),
        relation: "editor",
        object: obj("tenant", tenant.id),
      });
      if (!canEdit) {
        return AppError.unauthorized("You do not have permission to create notes");
      }

      // Verify founder profile exists and belongs to tenant
      const profile = await db("founder_profile")
        .where("id", founderProfileId)
        .where("tenant_id", tenantId)
        .first();

      if (!profile) {
        return AppError.notFound("Founder profile not found");
      }

      // Validate that plain text or attachments exist
      if (!plainText.trim() && attachments.length === 0) {
        return AppError.badRequest("Note must have content or attachments");
      }

      // Validate attachment count
      if (attachments.length > 5) {
        return AppError.badRequest("Maximum 5 attachments allowed per note");
      }

      // Determine depth and root_note_id for threading
      let depth = 0;
      let rootNoteId: string | null = null;

      if (parentNoteId) {
        const parentNote = await db("founder_note")
          .where("id", parentNoteId)
          .where("founder_profile_id", founderProfileId)
          .first();

        if (!parentNote) {
          return AppError.notFound("Parent note not found");
        }

        depth = (parentNote.depth ?? 0) + 1;
        rootNoteId = parentNote.root_note_id ?? parentNote.id;
      }

      // Insert note
      const [note] = await db("founder_note")
        .insert({
          founder_profile_id: founderProfileId,
          tenant_id: tenantId,
          created_by_user_id: session.user.id,
          content_json: db.raw("?::jsonb", [JSON.stringify(contentJson ?? {})]),
          plain_text: plainText,
          mentions_json: db.raw("?::jsonb", [JSON.stringify([])]),
          attachments_json: db.raw("?::jsonb", [JSON.stringify(attachments ?? [])]),
          parent_note_id: parentNoteId ?? null,
          root_note_id: rootNoteId,
          depth: depth,
          note_type: "note",
          tags_json: db.raw("?::jsonb", [JSON.stringify([])]),
          created_at: db.fn.now(),
          updated_at: db.fn.now(),
        })
        .returning("id");

      revalidatePath(`/t/${tenant.slug}/dashboard/users/${profile.user_id}`);

      // Invalidate notes cache
      revalidateTag(`founder-notes-${founderProfileId}`);
      revalidateTag(`founder-notes-tenant-${tenantId}`);

      return { success: true, noteId: note.id };
    },
    {
      params: input,
      metricName: "action.founders.createNote",
      session,
    }
  );
}
