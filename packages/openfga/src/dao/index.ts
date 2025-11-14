import {
  ClientListObjectsRequest,
  ClientListUsersRequest,
  ClientReadRequest,
  Tuple,
  User,
  WriteRequestDeletesOnMissing,
  WriteRequestWritesOnDuplicate,
} from "@openfga/sdk";
import { getAuthorizationModelId, getFgaClient } from "../client";
import type { CheckInput, GrantInput, IOpenFgaDao, RevokeInput, UpsertInput } from "./types";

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
          user: input.user,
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
        {
          authorizationModelId,
          conflict: {
            onDuplicateWrites: WriteRequestWritesOnDuplicate.Ignore,
            onMissingDeletes: WriteRequestDeletesOnMissing.Ignore,
          },
        }
      );
    });
  }

  async listUsers(input: ClientListUsersRequest): Promise<User[]> {
    const client = getFgaClient();
    return this.withModel(async (authorizationModelId) => {
      const resp = await client.listUsers(input, { authorizationModelId });
      return resp.users;
    });
  }

  async listObjects(input: ClientListObjectsRequest): Promise<string[]> {
    const client = getFgaClient();
    return this.withModel(async (authorizationModelId) => {
      const resp = await client.listObjects(input, { authorizationModelId });
      return resp.objects;
    });
  }

  async read(input: ClientReadRequest): Promise<Tuple[]> {
    const client = getFgaClient();
    return this.withModel(async (authorizationModelId) => {
      const resp = await client.read(input);
      return resp.tuples;
    });
  }

  async upsert(input: UpsertInput): Promise<void> {
    const client = getFgaClient();
    await this.withModel(async (authorizationModelId) => {
      await client.write(
        {
          writes: [
            {
              object: input.object,
              relation: input.newRelation,
              user: input.user,
            },
          ],
          deletes: [
            {
              object: input.object,
              relation: input.oldRelation,
              user: input.user,
            },
          ],
        },
        {
          authorizationModelId,
          conflict: {
            onDuplicateWrites: WriteRequestWritesOnDuplicate.Ignore,
            onMissingDeletes: WriteRequestDeletesOnMissing.Ignore,
          },
        }
      );
    });
  }
}
