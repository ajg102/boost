import { DecryptedTenantCrmConfig } from "@boost/db";
import { ApiError, HttpErrorStatus } from "@boost/error";
import getValidAccessToken from "../getValidAccessToken";

class MondayClient {
  constructor(
    private readonly connection: DecryptedTenantCrmConfig,
    private readonly boardId: string
  ) {}

  async createItem(item: Record<string, any>) {
    try {
      const token = await getValidAccessToken(this.connection);
      const mutation = `
      mutation ($boardId: ID!, $itemName: String!, $columnValues: JSON!) {
        create_item(
          board_id: $boardId,
          item_name: $itemName,
          column_values: $columnValues,
          create_labels_if_missing: true
        ) {
          id
          name
        }
      }
    `;
      const variables = {
        boardId: this.boardId,
        itemName: "Boost Integration Test",
        columnValues: JSON.stringify(item),
      };

      const res = await fetch("https://api.monday.com/v2", {
        method: "POST",
        headers: { Authorization: token, "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables }),
      });
      const json = await res.json();
      console.log(json);
      if (json.errors) {
        const msg = json.errors.map((e: any) => e.message).join("; ");
        return ApiError.from(new Error(msg), {
          titleForLogs: "Create Item in Monday",
          defaultStatus: HttpErrorStatus.INTERNAL_SERVER_ERROR,
          instance: "https://api.monday.com/v2",
        });
      }
      return {
        externalId: json.data.create_item.id,
        externalSystemUrl: json.data.create_item.name,
        message: `Item created successfully: ${json.data.create_item.name}`,
      };
    } catch (error) {
      return ApiError.from(error, {
        titleForLogs: "Create Item in Monday",
        defaultStatus: HttpErrorStatus.INTERNAL_SERVER_ERROR,
        instance: "https://api.monday.com/v2",
      });
    }
  }
}

export default MondayClient;
