import { Knex } from "knex";

export interface IFormAnswerDao {
  getBySessionId(
    {
      sessionId,
      tenantId,
      formId,
    }: {
      sessionId: string;
      tenantId: string;
      formId: string;
    },
    trx?: Knex.Transaction
  ): Promise<Record<string, unknown>>;
}
