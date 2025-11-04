"use server";

import { appEnvSchema } from "@boost/config/web";
import { initDao, knex, TenantId } from "@boost/db";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";
import { deleteFromS3, uploadToS3 } from "services/aws/s3";

const ACCEPTED_MIME_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/svg+xml": "svg",
  "image/webp": "webp",
};

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

function buildLogoUrl(tenantId: string, extension: string, etag?: string) {
  const version = etag ? encodeURIComponent(etag) : Date.now().toString(36);
  return `/api/tenant-assets/${tenantId}/logo.${extension}?v=${version}`;
}

async function removeOtherLogoVariants(
  tenantId: string,
  currentExtension: string,
  bucketName: string
) {
  const otherExtensions = Object.values(ACCEPTED_MIME_TYPES).filter(
    (ext) => ext !== currentExtension
  );

  await Promise.all(
    otherExtensions.map((ext) =>
      deleteFromS3({
        bucketName,
        key: `tenants/${tenantId}/logo.${ext}`,
      })
    )
  );
}

export async function uploadTenantLogo(formData: FormData) {
  const maybeAdminSession = await getAdminSession();
  return safeAction(
    async () => {
      if (maybeAdminSession instanceof AppError) {
        redirect("/admin/login");
      }

      const tenantId = formData.get("tenantId");
      const file = formData.get("file");

      if (typeof tenantId !== "string" || tenantId.trim().length === 0) {
        return AppError.validation({ tenantId: "Tenant identifier is required" });
      }

      if (!(file instanceof File)) {
        return AppError.validation({ file: "A logo image file must be provided" });
      }

      if (file.size === 0) {
        return AppError.validation({ file: "The selected file is empty" });
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        return AppError.validation({ file: "Logo files must be 5MB or smaller" });
      }

      const extension = ACCEPTED_MIME_TYPES[file.type];
      if (!extension) {
        return AppError.validation({
          file: "Unsupported file type. Use PNG, JPEG, SVG, or WebP images",
        });
      }

      const dao = initDao(knex());
      const tenant = await dao.tenant.getTenantById(tenantId);

      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      const bucketName = appEnvSchema.ASSETS_BUCKET_NAME;
      if (!bucketName) {
        return AppError.dependency("Asset storage is not configured");
      }

      const key = `tenants/${tenantId}/logo.${extension}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      const uploadResult = await uploadToS3({
        bucketName,
        key,
        body: buffer,
        contentType: file.type,
        cacheControl: "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800",
      });

      if (!uploadResult.success) {
        return AppError.dependency("Unable to upload tenant logo", {
          details: { reason: uploadResult.error },
        });
      }

      await removeOtherLogoVariants(tenantId, extension, bucketName);

      const db = knex();
      const result = await db.transaction(async (trx) => {
        const dao = initDao(trx);

        const logoUrl = buildLogoUrl(tenantId, extension, uploadResult.etag);

        let tenantBrand = await dao.tenantBrand.updateTenantBrand(tenantId as TenantId, {
          logo_url: logoUrl,
        });

        if (!tenantBrand) {
          tenantBrand = await dao.tenantBrand.create({
            tenant_id: tenant.id,
            theme_json: {},
            logo_url: logoUrl,
          });
        }

        return { tenantBrand, logoUrl };
      });

      if (result instanceof AppError) {
        return result;
      }

      const { tenantBrand, logoUrl } = result;

      revalidatePath("/admin", "layout");
      revalidatePath(`/admin/${tenant.id}/overview`);
      revalidatePath(`/admin/${tenant.id}/theme`);
      revalidatePath(`/t/${tenant.slug}`, "layout");

      return { tenantBrand, logoUrl };
    },
    {
      params: { tenantId: formData.get("tenantId") },
      metricName: "action.admin.uploadTenantLogo",
      session: maybeAdminSession instanceof AppError ? null : maybeAdminSession,
    }
  );
}
