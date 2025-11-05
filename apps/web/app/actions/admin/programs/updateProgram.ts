"use server";

import { initDao, knex } from "@boost/db";
import { AppError, safeAction } from "models/error";
import { programSchema, ProgramSchema } from "models/forms/admin-forms.zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import getAdminSession from "services/auth/getAdminSession";

const updateProgram = async (input: ProgramSchema) => {
  const maybeAdminSession = await getAdminSession();
  if (maybeAdminSession instanceof AppError) {
    redirect("/admin/login");
  }
  return safeAction(
    async () => {
      const parsedInput = programSchema.parse(input);

      let agentConfig: any;
      const configValue = parsedInput.agent_config_json;

      if (typeof configValue === "string") {
        try {
          agentConfig = JSON.parse(configValue) ?? {};
        } catch {
          agentConfig = {};
        }
      } else if (configValue !== null && typeof configValue === "object") {
        // Create a shallow copy to avoid mutating the original input
        agentConfig = { ...configValue };
      } else {
        agentConfig = {};
      }

      agentConfig.available_to_agent = parsedInput.is_active;

      const dao = initDao(knex());
      const updatedProgram = await dao.program.update(parsedInput.id, {
        name: parsedInput.name,
        summary: parsedInput.summary,
        agent_config_json: agentConfig,
        application_url: parsedInput.application_url,
        program_url: parsedInput.program_url,
        cost: parsedInput.cost,
        tags: parsedInput.tags,
        duration: parsedInput.duration,
        location: parsedInput.location,
        deadlines: parsedInput.deadlines,
        eligibility: parsedInput.eligibility,
      });

      if (!updatedProgram) {
        return AppError.notFound("Program not found");
      }

      revalidatePath(`/admin/${parsedInput.tenant_id}/programs/${parsedInput.id}`);

      return updatedProgram;
    },
    {
      params: input,
      metricName: "action.admin.updateProgram",
      session: maybeAdminSession,
    }
  );
};

export default updateProgram;
