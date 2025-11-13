import {
  ClientListObjectsRequest,
  ClientListUsersRequest,
  ClientReadRequest,
  Tuple,
  User,
} from "@openfga/sdk";
import { z } from "zod";

export type FgaRelation = string; // e.g., 'admin' | 'member' | 'viewer'…

export type ObjectType = "system" | "tenant" | "journey";

export type ObjectRef = `${ObjectType}:${string}`;

/**
 * Direct user reference (most common).
 * For usersets, you can also pass a tuple userset form.
 */
export type UserRef = `user:${string}`;

export type UsersetRef =
  | UserRef
  | {
      // Userset reference: e.g., { type:'tenant', id:'t1', relation:'admin' }
      type: ObjectType;
      id: string;
      relation: FgaRelation;
    };

export type SubjectRef =
  | UserRef // e.g. "user:abc"
  | ObjectRef // e.g. "system:root"  ← needed for tenant#global
  | { type: ObjectType; id: string; relation: FgaRelation }; // e.g. program:1#editor

export const objectIdRegex = /^[A-Za-z0-9/_\-.:|@]+$/;
export const objectTypeRegex = /^[a-z][a-z0-9_]*$/;

export const objectRefSchema = z.custom<ObjectRef>((val) => {
  if (typeof val !== "string") return false;
  const [type, id] = val.split(":", 2);
  return !!type && !!id && objectTypeRegex.test(type) && objectIdRegex.test(id);
}, "Invalid FGA object ref (must be like tenant:abc-123)");

export type CheckInput = {
  user: UserRef;
  relation: FgaRelation;
  object: ObjectRef;
};

export type GrantInput = {
  object: ObjectRef;
  relation: FgaRelation;
  user: SubjectRef;
};

export type UpsertInput = {
  object: ObjectRef;
  oldRelation: FgaRelation;
  newRelation: FgaRelation;
  user: UserRef;
};

export type RevokeInput = GrantInput;

export interface IOpenFgaDao {
  check(input: CheckInput): Promise<boolean>;
  assert(input: CheckInput, err?: Error): Promise<void>;
  read(input: ClientReadRequest): Promise<Tuple[]>;
  grant(input: GrantInput): Promise<void>;
  revoke(input: RevokeInput): Promise<void>;
  upsert(input: UpsertInput): Promise<void>;
  batchGrant(items: GrantInput[]): Promise<void>;
  batchRevoke(items: RevokeInput[]): Promise<void>;

  listUsers(input: ClientListUsersRequest): Promise<User[]>;
  listObjects(input: ClientListObjectsRequest): Promise<string[]>;
}
