import { Err, Ok } from "./types";

/** Type guard for Ok */
export function isOk<T>(r: Ok<T> | Err): r is Ok<T> {
  return r.ok === true;
}

/** Type guard for Err */
export function isErr<T>(r: Ok<T> | Err): r is Err {
  return r.ok === false;
}
