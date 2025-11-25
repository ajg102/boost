import { NonRetriableError } from "inngest";
import handlebars from "lib/handlebars";
import { httpRequestChannel } from "../channels/http-request-channel";
import { WorkflowExecutor } from "../types";

type HttpRequestExecutorParams = {
  variableName: string;
  endpoint?: string;
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  body?: string;
};

export const httpRequestExecutor: WorkflowExecutor<HttpRequestExecutorParams> = async ({
  data,
  nodeId,
  context,
  step,
  workflowId,
  publish,
}) => {
  try {
    await publish(
      httpRequestChannel().status({
        nodeId,
        status: "loading",
      })
    );
    if (!data.endpoint) {
      throw new NonRetriableError("Endpoint is required");
    }

    const options = await step.run("prepare-http-request", async () => {
      let optionsInit: RequestInit = {
        method: data.method || "GET",
        headers: {
          "Content-Type": "application/json",
        },
      };

      if (data.body) {
        optionsInit.body = handlebars.compile(data.body)(context);
      }

      return optionsInit;
    });

    const endpoint = handlebars.compile(data.endpoint)(context);
    const response = await step.fetch(endpoint, options as RequestInit);

    const responseData = await step.run("parse-response", async () => {
      if (!response.ok) {
        throw new Error(`Failed to fetch ${data.endpoint}: ${response.statusText}`);
      }
      const contentType = response.headers.get("content-type");
      if (contentType?.includes("application/json")) {
        return await response.json();
      }
      return await response.text();
    });

    await publish(
      httpRequestChannel().status({
        nodeId,
        status: "success",
      })
    );

    return {
      ...context,
      [data.variableName]: responseData,
    };
  } catch (error) {
    await publish(
      httpRequestChannel().status({
        nodeId,
        status: "error",
      })
    );
    throw error;
  }
};
