import { getAuthorizationModelId, getFgaClient } from "../client";
import type { CheckInput, GrantInput, IOpenFgaDao, RevokeInput } from "./types";

export class OpenFgaDao implements IOpenFgaDao {
  constructor() {}

  private async withModel<T>(fn: (modelId: string) => Promise<T>) {
    const modelId = await getAuthorizationModelId();
    return fn(modelId);
  }

  async check(input: CheckInput): Promise<boolean> {
    const client = getFgaClient();
    return this.withModel(async (authorizationModelId) => {
      const resp = await client.check(
        {
          user: typeof input.user === "string" ? input.user : `user:${input.user as any}`,
          relation: input.relation,
          object: input.object,
        },
        { authorizationModelId }
      );
      return !!resp.allowed;
    });
  }

  async assert(input: CheckInput, err: Error = new Error("Forbidden")): Promise<void> {
    const ok = await this.check(input);
    if (!ok) throw err;
  }

  async grant(input: GrantInput): Promise<void> {
    return this.batchGrant([input]);
  }

  async revoke(input: RevokeInput): Promise<void> {
    return this.batchRevoke([input]);
  }

  async batchGrant(items: GrantInput[]): Promise<void> {
    if (!items.length) return;
    const client = getFgaClient();
    await this.withModel(async (authorizationModelId) => {
      await client.write(
        {
          writes: items.map((i) => ({
            user:
              typeof i.user === "string"
                ? i.user
                : `${i.user.type}:${i.user.id}#${i.user.relation}`,
            relation: i.relation,
            object: i.object,
          })),
        },
        { authorizationModelId }
      );
    });
  }

  async batchRevoke(items: RevokeInput[]): Promise<void> {
    if (!items.length) return;
    const client = getFgaClient();
    await this.withModel(async (authorizationModelId) => {
      await client.write(
        {
          deletes: items.map((i) => ({
            user:
              typeof i.user === "string"
                ? i.user
                : `${i.user.type}:${i.user.id}#${i.user.relation}`,
            relation: i.relation,
            object: i.object,
          })),
        },
        { authorizationModelId }
      );
    });
  }
}
