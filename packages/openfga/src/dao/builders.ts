import type { FgaRelation, ObjectRef, ObjectType, UserRef, UsersetRef } from "./types";

export function obj(type: ObjectType, id: string): ObjectRef {
  // Minimal normalization; fail fast for common mistakes that trigger "invalid 'object' field format"
  if (!type || !/^[a-z][a-z0-9_]*$/.test(type)) {
    throw new Error(`OpenFGA: invalid object type "${type}"`);
  }
  if (!id || !/^[A-Za-z0-9/_\-.:|@]+$/.test(id)) {
    throw new Error(`OpenFGA: invalid object id "${id}"`);
  }
  return `${type}:${id}`;
}

export function user(id: string): UserRef {
  if (!id) throw new Error("OpenFGA: user id required");
  return `user:${id}`;
}

/** Build a userset reference like { type:'tenant', id, relation:'admin' } */
export function userset(type: ObjectType, id: string, relation: FgaRelation): UsersetRef {
  return { type, id, relation };
}
