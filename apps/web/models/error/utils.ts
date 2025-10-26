import { Err, Ok } from "./types";

/**
 * Determines whether the given result is the `Ok` variant.
 *
 * @param r - The result value to test
 * @returns `true` if `r` is `Ok<T>`, `false` otherwise.
 */
export function isOk<T>(r: Ok<T> | Err): r is Ok<T> {
  return r.ok === true;
}

/**
 * Determines whether a discriminated result value is the `Err` variant.
 *
 * @param r - The result to test
 * @returns `true` if `r` is an `Err`, `false` otherwise.
 */
export function isErr<T>(r: Ok<T> | Err): r is Err {
  return r.ok === false;
}