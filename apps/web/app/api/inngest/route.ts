import { serve } from "inngest/next";
import { inngest } from "services/inngest/client";
import { executeWorkflow } from "services/inngest/functions/executeWorkflow";

// Create an API that serves zero functions
export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [executeWorkflow],
});
