import { initDao, knex } from "@boost/db";
import {
  FormAnswer,
  JourneyMilestone,
  JourneyRecommendation,
  JourneySessionId,
  JourneyTodo,
  ProgramVersion,
  TenantId,
} from "@boost/types";

const getPdfData = async (journeySessionId: JourneySessionId, tenantId: TenantId) => {
  const db = knex();
  const dao = initDao(db);
  const [recommendations, todos, milestones, formAnswers, programVersions, tenant, tenantBrand] =
    await Promise.all([
      db<JourneyRecommendation>("journey_recommendation")
        .where("journey_session_id", journeySessionId)
        .select("*"),
      db<JourneyTodo>("journey_todo").where("journey_session_id", journeySessionId).select("*"),
      db<JourneyMilestone>("journey_milestone")
        .where("journey_session_id", journeySessionId)
        .select("*"),
      db<FormAnswer>("form_answer").where("journey_session_id", journeySessionId).select("*"),
      db<ProgramVersion>("program_version")
        .where("tenant_id", tenantId)
        .where("is_current", true)
        .select("*"),
      dao.tenant.getTenantById(tenantId),
      dao.tenantBrand.getByTenantId(tenantId),
    ]);

  if (!tenant) {
    throw new Error("Tenant not found");
  }

  return {
    recommendations,
    todos,
    milestones,
    formAnswers,
    programs: programVersions,
    tenant,
    tenantBrand,
    journeySessionId,
  };
};

export default getPdfData;
