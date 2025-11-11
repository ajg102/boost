import type { ProgramVersion } from "@boost/db";
import { AiPreferences } from "models/ai-preferences.zod";
import { AppError } from "models/error";
import { BedrockRouter } from "services/aws/bedrock";
import { buildScoringMessage } from "../scoring/buildMessage";
import { SCORING_SYSTEM_PROMPT } from "../scoring/prompt";
import { buildAnthropicMessagesOneBlock } from "./buildMessage";
import { coerceOutput } from "./coerceOutput";
import { SYSTEM_PROMPT } from "./prompt";

const invokeJourneyGeneration = async ({
  tenantPrefs,
  programs,
  formAnswers,
  journeyId,
}: {
  tenantPrefs: AiPreferences;
  programs: ProgramVersion[];
  formAnswers: Record<string, any>[];
  journeyId: string;
}) => {
  const router = new BedrockRouter();
  const messages = buildAnthropicMessagesOneBlock({
    tenantPrefs,
    programs,
    formAnswers,
  });

  const scoringMessages = buildScoringMessage({
    formAnswers,
  });

  try {
    await router.asyncScore({
      system: SCORING_SYSTEM_PROMPT,
      messages: scoringMessages,
      journeyId,
      temperature: tenantPrefs.model_policy.temperature,
      maxTokens: 10000,
      task: "planner",
    });
  } catch (error) {
    // TODO: handle error, non blocking
    console.error(error);
  }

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
