import type { FgaRelation, ObjectRef, ObjectType, UserRef, UsersetRef } from "./types";

/**
 * Build a normalized OpenFGA object reference string.
 *
 * @param type - The object type (must start with a lowercase letter and contain only lowercase letters, digits, or underscores)
 * @param id - The object identifier (must be non-empty and may contain alphanumeric characters and the symbols / _ - . : | @)
 * @returns The object reference in the form `"<type>:<id>"`
 * @throws Error if `type` is invalid (message: `OpenFGA: invalid object type "<type>"`) or if `id` is invalid (message: `OpenFGA: invalid object id "<id>"`)
 */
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

/**
 * Builds a user reference string.
 *
 * @param id - The user identifier
 * @returns The user reference in the form `user:<id>`
 */
export function user(id: string): UserRef {
  if (!id) throw new Error("OpenFGA: user id required");
  return `user:${id}`;
}

/**
 * Constructs a userset reference object linking an object type and id to a relation.
 *
 * @param type - The object type (for example, "tenant")
 * @param id - The object identifier
 * @param relation - The relation name (for example, "admin")
 * @returns An object with `type`, `id`, and `relation` representing a userset reference
 */
export function userset(type: ObjectType, id: string, relation: FgaRelation): UsersetRef {
  return { type, id, relation };
}