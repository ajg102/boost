import { FormAnswer, JourneySessionId, ProgramVersion, Tenant } from "@boost/db";
import type { Knex } from "knex";
import { aiPreferencesSchema } from "models/ai-preferences.zod";

const defaultAgent = {
  weight: 1,
  eligibility: { exclude_if: [] as string[], tags_any_of: [] as string[] },
  available_to_agent: true,
} as const;

export const generateJourneyContext = async (
  knex: Knex,
  tenant: Tenant,
  journeySessionId: string
) => {
  // fetch tenant prefs and programs + answers (adjust to your loaders)
  const prefs = aiPreferencesSchema.parse(tenant.ai_prefs_json);

  const rawPrograms = await knex<ProgramVersion>("program_version")
    .where({ tenant_id: tenant.id })
    .where("is_current", true);

  const formAnswers = await knex<FormAnswer>("form_answer")
    .select("field_label_snapshot", "value_json")
    .where({ journey_session_id: journeySessionId as JourneySessionId, tenant_id: tenant.id });

  const programs = rawPrograms.filter((p) => {
    const cfg = { ...defaultAgent, ...(p.agent_config_json ?? {}) } as any;
    if (cfg.available_to_agent !== true) return false;

    return true;
  });

  return { prefs, programs, formAnswers };
};
