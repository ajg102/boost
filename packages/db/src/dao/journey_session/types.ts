import type { JourneysSession, Tenant, UserSession } from "@boost/types";
import type { Knex } from "knex";

export interface CreateJourneySessionParams {
  user_session_id: string;
  entry_form_id: string;
  attrs_json?: unknown;
}

export interface GetJourneySessionByUserSessionParams {
  user_session_id: string;
  entry_form_id: string;
  status?: "active" | "completed" | "abandoned";
}

export interface GetCompletedJourneyBySessionParams {
  journeyId: string;
  user_id: string;
  tenant_id: string;
}

export interface JourneySessionWithUserSessionAndTenant {
  journey: JourneysSession;
  userSession: UserSession;
  tenant: Tenant;
}

export interface IJourneySessionDao {
  getById(id: string, trx?: Knex.Transaction): Promise<JourneysSession | undefined>;
  getByIdWithUserSessionAndTenant(
    id: string,
    trx?: Knex.Transaction
  ): Promise<JourneySessionWithUserSessionAndTenant | undefined>;
  getByUserSessionAndForm(
    params: GetJourneySessionByUserSessionParams,
    trx?: Knex.Transaction
  ): Promise<JourneysSession | undefined>;
  getCompletedJourneyBySession(
    params: GetCompletedJourneyBySessionParams,
    trx?: Knex.Transaction
  ): Promise<JourneysSession | undefined>;
  getSessionForHashCheck(
    id: string,
    trx?: Knex.Transaction
  ): Promise<{ id: string; attrs_json: any } | undefined>;
  create(params: CreateJourneySessionParams, trx?: Knex.Transaction): Promise<JourneysSession>;
  upsertActiveSession(
    params: CreateJourneySessionParams,
    trx?: Knex.Transaction
  ): Promise<JourneysSession>;
  updateStatus(
    id: string,
    status: "active" | "completed" | "abandoned",
    trx?: Knex.Transaction
  ): Promise<JourneysSession | undefined>;
  updateAttrs(
    id: string,
    attrs_json: unknown,
    trx?: Knex.Transaction
  ): Promise<JourneysSession | undefined>;
}
