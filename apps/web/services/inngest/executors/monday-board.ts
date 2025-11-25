import { createAmazonBedrock } from "@ai-sdk/amazon-bedrock";
import { fromIni } from "@aws-sdk/credential-provider-ini";
import { knex, TenantSettings } from "@boost/db";
import { generateObject } from "ai";
import { NonRetriableError } from "inngest";
import mondayFetch from "services/integrations/monday/mondayFetch";
import { z } from "zod";
import { mondayBoardChannel } from "../channels/monday-board-channel";
import { WorkflowExecutor } from "../types";

type MondayColumn = { id: string; title: string; type: string; settings_str: string | null };
type MondayGroup = { id: string; title: string };

type MondayBoardExecutorParams = {
  boardId?: string;
  groupId?: string;
  variableName: string;
};

export const mondayBoardExecutor: WorkflowExecutor<MondayBoardExecutorParams> = async ({
  data,
  nodeId,
  context,
  step,
  workflowId,
  publish,
}) => {
  try {
    await publish(
      mondayBoardChannel().status({
        nodeId,
        status: "loading",
      })
    );

    if (!data.boardId || !data.groupId) {
      throw new NonRetriableError("Board ID and group ID are required");
    }

    const db = knex();
    const tenant_settings = await db<TenantSettings>("tenant_settings")
      .where("tenant_id", context.tenantId as string)
      .where("key", "crm.monday.credentials")
      .first();
    if (!tenant_settings?.value || typeof tenant_settings.value !== "object") {
      throw new NonRetriableError("Monday credentials not found");
    }
    const apiKey = (tenant_settings.value as { access_token: string }).access_token;

    const introspect = await step.run("introspect board", async () => {
      const q = `
          query ($boardId: [ID!]) {
            boards (ids: $boardId) {
              id name
              columns { id title type settings_str }
              groups { id title }
            }
          }
        `;
      return mondayFetch<{
        boards: { id: string; name: string; columns: MondayColumn[]; groups: MondayGroup[] }[];
      }>(apiKey, q, { boardId: data.boardId });
    });

    const board = introspect.boards[0];
    if (!board) {
      throw new NonRetriableError("Board not found");
    }

    const group = board.groups.find((g: MondayGroup) => g.id === data.groupId);
    if (!group) {
      throw new NonRetriableError("Group not found");
    }

    // Parse column settings to extract available options for status/dropdown columns
    const columnsWithOptions = board.columns.map((col) => {
      let options: string[] | null = null;
      if (col.settings_str && (col.type === "status" || col.type === "dropdown")) {
        try {
          const settings = JSON.parse(col.settings_str);
          // Status columns can have labels as object, array, or labels_by_index
          if (settings.labels) {
            if (Array.isArray(settings.labels)) {
              options = settings.labels
                .map((label: any) =>
                  typeof label === "string" ? label : label?.text || label?.label || String(label)
                )
                .filter(Boolean);
            } else if (typeof settings.labels === "object") {
              options = Object.values(settings.labels)
                .map((label: any) =>
                  typeof label === "string" ? label : label?.text || label?.label || String(label)
                )
                .filter(Boolean);
            }
          } else if (settings.labels_by_index) {
            options = Object.values(settings.labels_by_index)
              .map((label: any) =>
                typeof label === "string" ? label : label?.text || label?.label || String(label)
              )
              .filter(Boolean);
          }
          // Dropdown columns might have options array
          if (col.type === "dropdown" && settings.options && Array.isArray(settings.options)) {
            options = settings.options
              .map((option: any) =>
                typeof option === "string"
                  ? option
                  : option?.text || option?.label || String(option)
              )
              .filter(Boolean);
          }
        } catch (e) {
          // Ignore parse errors
        }
      }
      return {
        ...col,
        availableOptions: options,
      };
    });

    const submission = context.submission as {
      answers?: Record<string, unknown>;
      user?: { name?: string; email?: string };
    };

    const aiOutput = await step.run("map form fields to Monday columns", async () => {
      const bedrock = createAmazonBedrock({
        region: process.env.AWS_REGION || "us-east-1",
        ...(process.env.AWS_PROFILE
          ? { credentials: fromIni({ profile: process.env.AWS_PROFILE }) }
          : {}),
      });

      const data = await generateObject({
        model: bedrock("us.anthropic.claude-3-5-sonnet-20241022-v2:0"),
        schema: z.object({
          columnMappings: z.record(
            z.string(), // column ID
            z.union([
              z.string(), // text, email, phone, link, person (user ID), date (YYYY-MM-DD)
              z.number(), // numbers
              z.boolean(), // checkbox
              z.array(z.string()), // multiselect/dropdown with multiple values
            ])
          ),
        }),
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `You are mapping form submission data to Monday.com board columns.

TASK:
Map the form submission answers to the appropriate Monday.com column values based on column type and available options.

COLUMN TYPE REQUIREMENTS:

1. **text** / **long_text**: Plain text string. Use the form answer as-is or combine multiple fields if needed.

2. **email**: Email address string. Extract from form answers or user.email.

3. **phone**: Phone number string. Format as plain text (e.g., "+1234567890" or "(123) 456-7890").

4. **numbers**: Numeric value. Convert to number. Handle decimals if present.

5. **date**: Date string in YYYY-MM-DD format. Convert from any date format in form answers.

6. **status**: Status column with predefined labels. 
   - Check the availableOptions array for valid labels
   - Return the EXACT label text that matches one of the available options
   - If no exact match, find the closest semantic match
   - If column has no availableOptions, return a reasonable status label

7. **dropdown**: Single-select dropdown with predefined options.
   - Check the availableOptions array for valid options
   - Return the EXACT option text that matches one of the available options
   - If no exact match, find the closest semantic match

8. **checkbox**: Boolean value (true/false). Convert form boolean/checkbox answers to boolean.

9. **person**: User ID or email. Use user.email or extract from form answers.

10. **link**: URL string. Extract URLs from form answers.

11. **rating**: Number (typically 1-5). Convert to number.

12. **name**: Item name (usually auto-generated, but can be set). Use a descriptive name from form data.

MAPPING STRATEGY:
- Match form question keys to column titles using semantic similarity
- Prefer exact title matches, then fuzzy matches
- For status/dropdown columns: ONLY use values from availableOptions if provided
- For dates: Convert to YYYY-MM-DD format
- For numbers: Ensure numeric type
- For checkboxes: Convert to boolean
- Skip columns that don't have relevant data (don't include them in the mapping)
- The "name" column is special - use a meaningful name from the submission (e.g., user name, company name, or a combination)

OUTPUT:
Return a JSON object where keys are Monday column IDs and values are the formatted values for that column.
Only include columns that have relevant data to map.`,
              },
              {
                type: "text",
                text: `Monday.com Board Columns:
${JSON.stringify(
  columnsWithOptions.map((col) => ({
    id: col.id,
    title: col.title,
    type: col.type,
    availableOptions: col.availableOptions,
  })),
  null,
  2
)}`,
              },
              {
                type: "text",
                text: `Form Submission Data:
${JSON.stringify(submission, null, 2)}`,
              },
            ],
          },
        ],
      });
      return data.object;
    });

    // Format column values for Monday.com API based on column type
    const formatColumnValue = (
      columnId: string,
      value: string | number | boolean | string[],
      columnType: string
    ): any => {
      const column = board.columns.find((col) => col.id === columnId);
      if (!column) return null;

      switch (columnType) {
        case "status": {
          // Status columns need { label: "Label Text" }
          const label = typeof value === "string" ? value : String(value);
          return { label };
        }
        case "date": {
          // Date columns need { date: "YYYY-MM-DD" }
          const dateStr = typeof value === "string" ? value : String(value);
          return { date: dateStr };
        }
        case "numbers": {
          // Numbers can be passed as numeric string or number
          return typeof value === "number" ? value : parseFloat(String(value));
        }
        case "checkbox": {
          // Checkbox is boolean
          return value === true || value === "true";
        }
        case "dropdown": {
          // Dropdown can be single value or array
          if (Array.isArray(value)) {
            return { ids: value };
          }
          return { ids: [String(value)] };
        }
        case "person": {
          // Person columns need { personsAndTeams: [{ id: userId, kind: "person" }] }
          // If value is email, we'd need to resolve to user ID, but for now use as-is
          const personId = typeof value === "string" ? value : String(value);
          return { personsAndTeams: [{ id: personId, kind: "person" }] };
        }
        case "email":
        case "phone":
        case "link": {
          // These are just strings
          return String(value);
        }
        case "text":
        case "long_text": {
          // Text fields are just strings
          return String(value);
        }
        case "rating": {
          // Rating is a number
          return typeof value === "number" ? value : parseInt(String(value), 10);
        }
        default: {
          // Default: try to use as string
          return String(value);
        }
      }
    };

    // Build column values object for Monday.com API
    const columnValues: Record<string, any> = {};
    for (const [columnId, value] of Object.entries(aiOutput.columnMappings)) {
      const column = board.columns.find((col) => col.id === columnId);
      if (column) {
        const formattedValue = formatColumnValue(columnId, value, column.type);
        if (formattedValue !== null) {
          columnValues[columnId] = formattedValue;
        }
      }
    }

    // Get item name from column mappings or use a default
    const nameColumn = board.columns.find((col) => col.type === "name");
    let itemName = "New Item";
    if (nameColumn && aiOutput.columnMappings[nameColumn.id]) {
      itemName = String(aiOutput.columnMappings[nameColumn.id]);
    } else if (submission.user?.name) {
      itemName = submission.user.name;
    } else if (submission.user?.email) {
      itemName = submission.user.email;
    }

    // Create the item in Monday.com
    const createdItem = await step.run("create Monday.com item", async () => {
      const mutation = `
        mutation ($boardId: ID!, $groupId: String!, $itemName: String!, $columnValues: JSON!) {
          create_item(
            board_id: $boardId,
            group_id: $groupId,
            item_name: $itemName,
            column_values: $columnValues
          ) {
            id
            name
          }
        }
      `;

      return mondayFetch<{
        create_item: { id: string; name: string };
      }>(apiKey, mutation, {
        boardId: data.boardId,
        groupId: data.groupId,
        itemName,
        columnValues: JSON.stringify(columnValues),
      });
    });

    await publish(
      mondayBoardChannel().status({
        nodeId,
        status: "success",
      })
    );

    return {
      ...context,
      board,
      mondayItem: createdItem.create_item,
    };
  } catch (error) {
    await publish(
      mondayBoardChannel().status({
        nodeId,
        status: "error",
      })
    );
    throw error;
  }
};
