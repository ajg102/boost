import formatAnswer from "@/lib/formatAnswer";
import { Knex } from "knex";
import { IFormAnswerDao } from "./types";

export class FormAnswerDao implements IFormAnswerDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  async getBySessionId(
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
  ): Promise<Record<string, unknown>> {
    const db = this.db(trx);
    const answers = await db("form_answer")
      .where("session_id", sessionId)
      .where("tenant_id", tenantId)
      .where("form_id", formId)
      .orderBy("created_at", "asc");
    const answersMap: Record<string, unknown> = {};

    answers.forEach((answer) => formatAnswer(answer, answersMap));
    return answersMap;
  }
}
