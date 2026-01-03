import getValidAccessToken from "../getValidAccessToken";
import { FieldDescriptor, ProviderMetadataAdapter, TargetDescriptor } from "./types";

export const mondayMetadataAdapter: ProviderMetadataAdapter = {
  async listTargets({ connection }) {
    const token = await getValidAccessToken(connection);
    const query = `
        query Boards {
          boards (limit: 50) {
            id
            name
          }
        }
      `;

    const res = await fetch("https://api.monday.com/v2", {
      method: "POST",
      headers: {
        Authorization: token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
    });

    const json = await res.json();

    return json.data.boards.map(
      (b: any): TargetDescriptor => ({
        id: `monday:board:${b.id}`,
        providerKey: "monday",
        label: `Board: ${b.name}`,
        kind: "board",
        config: { boardId: b.id },
      })
    );
  },

  async listFields({ connection, target }) {
    const token = await getValidAccessToken(connection);
    const { boardId } = target.config;

    const query = `
        query BoardColumns($boardId: [ID!]) {
          boards (ids: $boardId) {
            columns {
              id
              title
              type
            }
          }
        }
      `;

    const res = await fetch("https://api.monday.com/v2", {
      method: "POST",
      headers: {
        Authorization: token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, variables: { boardId: [boardId] } }),
    });

    const json = await res.json();
    const columns = json.data.boards[0].columns;

    console.log(new Set(columns.map((c: any) => c.type)));

    return columns.map(
      (c: any): FieldDescriptor => ({
        id: c.id, // column id
        label: c.title, // column title
        dataType: c.type,
        required: false, // Monday doesn't expose required at API level
        options:
          c.settings?.labels?.map((l: any) => ({
            value: l.id || l.value || String(l),
            label: l.name || l.label || String(l),
          })) ||
          c.options?.map((o: any) => ({
            value: o.value,
            label: o.label ?? o.value,
          })),
      })
    );
  },
};
