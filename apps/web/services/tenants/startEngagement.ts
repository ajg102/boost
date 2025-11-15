import { appEnvSchema } from "@boost/config/web";
import { ESOEngagementNotification } from "@boost/emails";
import { JourneyMilestone, JourneyRecommendation, JourneyTodo, Tenant } from "@boost/types";
import { User } from "next-auth";
import { Resend } from "resend";

type StartEngagementParams = {
  tenant: Tenant;
  journeyTodos: JourneyTodo[];
  journeyMilestones: JourneyMilestone[];
  journeyRecommendations: (JourneyRecommendation & {
    program_name: string;
    program_summary: string;
  })[];
  user: User;
  pdfBuffer: Buffer;
};

const startEngagement = async (params: StartEngagementParams) => {
  if (appEnvSchema.DISABLE_ENGAGEMENT_NOTIFICATIONS === "true") return;

  const { tenant, journeyTodos, journeyMilestones, journeyRecommendations, user, pdfBuffer } =
    params;

  const milestones = journeyMilestones.map((milestone) => ({
    title: milestone.title,
    description: milestone.summary ?? "",
    completed: milestone.state === "completed",
  }));

  const toAddresses: Set<string> = tenant.tenant_email
    ? new Set(tenant.tenant_email)
    : new Set(["blake@getboost.tech"]);
  if (appEnvSchema.STAGE !== "prod") {
    toAddresses.add("alex@getboost.tech");
  }

  if (!appEnvSchema.RESEND_API_KEY) return;
  const resend = new Resend(appEnvSchema.RESEND_API_KEY);
  await resend.emails.send({
    from: "blake@getboost.tech",
    to: Array.from(toAddresses),
    subject: `Boost Journey Generated for ${tenant.display_name}`,
    react: ESOEngagementNotification({
      submitterName: user.name ?? "",
      submitterEmail: user.email ?? "",
      submissionDate: new Date().toLocaleDateString(),
      matchedPrograms: journeyRecommendations
        .filter((recommendation) => Boolean(recommendation.program_name))
        .map((recommendation) => ({
          name: recommendation.program_name,
          description: recommendation.program_summary,
        })),
      actionItems: journeyTodos.map((todo) => ({
        title: todo.title,
        description: todo.description ?? "",
      })),
      milestones: milestones,
    }),
    attachments: [
      {
        content: pdfBuffer,
        filename: `business-journey-${user.name}-${new Date().toISOString().split("T")[0]}.pdf`,
      },
    ],
  });
};

export default startEngagement;
