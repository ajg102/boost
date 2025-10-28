import type { ProgramVersion } from "@boost/db";
import { AiPreferences } from "models/ai-preferences.zod";
import { AppError } from "models/error";
import { BedrockRouter } from "services/aws/bedrock";
import { buildAnthropicMessagesOneBlock } from "./buildMessage";
import { coerceOutput } from "./coerceOutput";
import { SYSTEM_PROMPT } from "./prompt";

const invokeJourneyGeneration = async ({
  tenantPrefs,
  programs,
  formAnswers,
}: {
  tenantPrefs: AiPreferences;
  programs: ProgramVersion[];
  formAnswers: Record<string, any>[];
}) => {
  const router = new BedrockRouter();
  const messages = buildAnthropicMessagesOneBlock({
    tenantPrefs,
    programs,
    formAnswers,
  });

  let json: any;
  try {
    json = await router.jsonComplete({
      system: SYSTEM_PROMPT,
      messages,
      task: "planner",
      temperature: tenantPrefs.model_policy.temperature,
      maxTokens: 8000,
    });
  } catch (error) {
    // TODO: handle error
    console.error(error);
    return AppError.internal("Failed to generate journey");
  }

  const output = coerceOutput(json);

  return output;
};

export default invokeJourneyGeneration;
