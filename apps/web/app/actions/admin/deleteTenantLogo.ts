"use server";

import { appEnvSchema } from "@boost/config/web";
import { initDao, knex, TenantId } from "@boost/db";
import { AppError, safeAction } from "models/error";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";
import { deleteFromS3 } from "services/aws/s3";

const ACCEPTED_MIME_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/svg+xml": "svg",
  "image/webp": "webp",
};

function extractLogoKey(logoUrl: string, tenantId: string) {
  const [path] = logoUrl.split("?");
  // Allow optional /api prefix before /tenant-assets
  const match = path.match(/^\/(?:api\/)?tenant-assets\/([^/]+)\/([^/]+)$/);
  if (!match) return null;

  const [, tenantSegment, fileName] = match;
  if (tenantSegment !== tenantId) return null;

  if (!/^[a-zA-Z0-9._-]+\.[a-zA-Z0-9]+$/.test(fileName)) {
    return null;
  }

  const extension = fileName.split(".").pop() ?? "";
  if (!Object.values(ACCEPTED_MIME_TYPES).includes(extension)) {
    return null;
  }

  return {
    key: `tenants/${tenantId}/${fileName}`,
    extension,
  } as const;
}

export async function deleteTenantLogo(formData: FormData) {
  const maybeAdminSession = await getAdminSession();
  return safeAction(
    async () => {
      if (maybeAdminSession instanceof AppError) {
        redirect("/admin/login");
      }

      const tenantId = formData.get("tenantId");
      if (typeof tenantId !== "string" || tenantId.trim().length === 0) {
        return AppError.validation({ tenantId: "Tenant identifier is required" });
      }

      const dao = initDao(knex());
      const tenant = await dao.tenant.getTenantById(tenantId);

      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      const brand = await dao.tenantBrand.getByTenantId(tenantId as TenantId);
      if (!brand || !brand.logo_url) {
        return AppError.notFound("No logo configured for this tenant");
      }

      const keyInfo = extractLogoKey(brand.logo_url, tenantId);
      if (!keyInfo) {
        return AppError.internal("Unable to resolve logo location");
      }

      const bucketName = appEnvSchema.ASSETS_BUCKET_NAME;
      if (!bucketName) {
        return AppError.dependency("Asset storage is not configured");
      }

      const deletion = await deleteFromS3({
        bucketName,
        key: keyInfo.key,
      });

      if (!deletion.success) {
        return AppError.dependency("Unable to delete tenant logo", {
          details: { reason: deletion.error },
        });
      }

      const updatedBrand = await dao.tenantBrand.updateTenantBrand(tenantId as TenantId, {
        logo_url: null,
      });

      revalidatePath("/admin", "layout");
      revalidatePath(`/admin/${tenant.id}/overview`);
      revalidatePath(`/admin/${tenant.id}/theme`);
      revalidatePath(`/t/${tenant.slug}`, "layout");

      return { tenantBrand: updatedBrand ?? null, logoUrl: null };
    },
    {
      params: { tenantId: formData.get("tenantId") },
      metricName: "action.admin.deleteTenantLogo",
      session: maybeAdminSession instanceof AppError ? null : maybeAdminSession,
    }
  );
}
