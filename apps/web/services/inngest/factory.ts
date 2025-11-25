import {
  FormAnswer,
  JourneyMilestone,
  JourneyRecommendation,
  JourneySession,
  JourneyTodo,
  knex,
  ProgramVersion,
  User,
  Workflow,
} from "@boost/db";
import { NodeType } from "components/workflow-editor/node-factory";
import { NonRetriableError } from "inngest";
import formatAnswer from "services/forms/format-answer";
import { httpRequestExecutor } from "./executors/http-request";
import { mondayBoardExecutor } from "./executors/monday-board";
import { manualTrigger } from "./triggers/manaul";
import { WorkflowExecutor } from "./types";

export const executorFactory: Record<NodeType, WorkflowExecutor> = {
  [NodeType.MONDAY_BOARD]: mondayBoardExecutor,
  [NodeType.HTTP_REQUEST]: httpRequestExecutor,
  [NodeType.MANUAL_TRIGGER]: manualTrigger,
  [NodeType.INITIAL]: async ({ context }) => {
    return context;
  },
  [NodeType.BOOST_FORM_SUBMISSION]: async ({ context, step, workflowId }) => {
    const result = await step.run("boost-form-submission", async () => {
      const db = knex();
      const workflow = await db<Workflow>("workflow").where("id", workflowId).first();
      if (!workflow) {
        throw new NonRetriableError("Workflow not found");
      }
      const journeySession = await db<JourneySession>("journey_session")
        .where("id", context.journeySessionId as string)
        .where("tenant_id", context.tenantId as string)
        .first();
      if (!journeySession) {
        throw new NonRetriableError("Form submission not found");
      }
      const user = await db<User>("user").where("id", journeySession.user_id).first();
      // Get form answers
      const formAnswers = await db<FormAnswer>("form_answer")
        .where("journey_session_id", journeySession.id)
        .where("tenant_id", context.tenantId as string)
        .select("*")
        .orderBy("created_at", "asc");

      // Format answers
      const answers: Record<string, unknown> = {};
      formAnswers.forEach((answer) => formatAnswer(answer, answers));
      const [recommendations, todos, milestones, programVersions] = await Promise.all([
        db<JourneyRecommendation>("journey_recommendation")
          .where("journey_session_id", journeySession.id)
          .where("tenant_id", context.tenantId as string)
          .orderBy("rank", "asc")
          .select("*"),
        db<JourneyTodo>("journey_todo")
          .where("journey_session_id", journeySession.id)
          .where("tenant_id", context.tenantId as string)
          .orderBy("rank", "asc")
          .select("*"),
        db<JourneyMilestone>("journey_milestone")
          .where("journey_session_id", journeySession.id)
          .where("tenant_id", context.tenantId as string)
          .orderBy("target_at", "desc")
          .select("*"),
        db<ProgramVersion>("program_version")
          .where("tenant_id", context.tenantId as string)
          .where("is_current", true)
          .select("*"),
      ]);

      return {
        recommendations,
        todos,
        milestones,
        programVersions,
        answers,
        user,
      };
    });
    return {
      ...context,
      submission: result,
    };
  },
};

export function getExecutor(nodeType: NodeType) {
  const executor = executorFactory[nodeType];
  if (!executor) {
    throw new Error(`Executor not found for node type: ${nodeType}`);
  }
  return executor;
}
