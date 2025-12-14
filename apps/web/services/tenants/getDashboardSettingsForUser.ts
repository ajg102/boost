import { initDao, knex, TenantFormSubmissionStatus, TenantSettingsAggregated } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { AppError } from "models/error";
import { TenantSettings, tenantSettingsSchema } from "models/tenant/settings";

type DashboardSettings = {
  isEditor: boolean;
  isViewer: boolean;
  statuses: TenantFormSubmissionStatus[];
  settings: TenantSettings;
};

const getDashboardSettingsForUser = async (
  userId: string | undefined,
  tenantId: string
): Promise<DashboardSettings | AppError> => {
  try {
    const db = knex();
    const dao = initDao(db);

    const tenant = await dao.tenant.getTenantById(tenantId);
    if (!tenant) {
      return AppError.notFound("Tenant not found");
    }

    const statuses = await db<TenantFormSubmissionStatus>("tenant_form_submission_status")
      .where("tenant_id", tenantId)
      .where("is_active", true)
      .whereNull("archived_at")
      .orderBy("sort_order", "asc");

    const tenantSettingsRecord = await db<TenantSettingsAggregated>("tenant_settings_aggregated")
      .where("tenant_id", tenantId)
      .first("settings");

    const settings = tenantSettingsSchema.parse(tenantSettingsRecord?.settings ?? {});

    if (!userId) {
      return {
        isEditor: false,
        isViewer: false,
        statuses,
        settings,
      };
    }

    const openfga = new OpenFgaDao();
    const [isEditor, isViewer] = await Promise.all([
      openfga.check({
        user: user(userId),
        relation: "editor",
        object: obj("tenant", tenantId),
      }),
      openfga.check({
        user: user(userId),
        relation: "viewer",
        object: obj("tenant", tenantId),
      }),
    ]);

    if (!isEditor && !isViewer) {
      return AppError.unauthorized("Unauthorized");
    }

    return {
      isEditor,
      isViewer,
      statuses,
      settings,
    };
  } catch (error) {
    console.error("getDashboardSettingsForUser failed", error);
    return AppError.internal("Failed to get dashboard settings for user", { cause: error });
  }
};

export default getDashboardSettingsForUser;
