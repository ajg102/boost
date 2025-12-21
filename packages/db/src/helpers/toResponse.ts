import { isDbErr, PgError, Result } from "@boost/error";

export const toResponse = async <T>(queryResult: Result<T, PgError>) => {
  if (isDbErr(queryResult)) {
    // throwing will trigger rollback of the transaction
    throw queryResult.error;
  }
  return queryResult.value;
};
