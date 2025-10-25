import { JourneysSession, JourneyStatus } from "@boost/types";
import type { Knex } from "knex";
import type {
  CreateJourneySessionParams,
  GetCompletedJourneyBySessionParams,
  GetJourneySessionByUserSessionParams,
  IJourneySessionDao,
  JourneySessionWithUserSessionAndTenant,
} from "./types";

/**
 * Data Access Object for journey session operations.
 * Provides methods to interact with the journeys_session table in the database.
 */
export class JourneySessionDao implements IJourneySessionDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  /**
   * Retrieves a journey session by its unique identifier.
   *
   * @param id - The unique identifier for the journey session
   * @param trx - Optional database transaction
   * @returns The journey session if found, undefined otherwise
   */
  async getById(id: string, trx?: Knex.Transaction): Promise<JourneysSession | undefined> {
    const db = this.db(trx);
    return db<JourneysSession>("journeys_session").where("id", id).first();
  }

  /**
   * Retrieves a journey session with its associated user session and tenant in a single query.
   * This is optimized for cases where you need all three related entities.
   *
   * @param id - The unique identifier for the journey session
   * @param trx - Optional database transaction
   * @returns Object containing journey, userSession, and tenant if found, undefined otherwise
   */
  async getByIdWithUserSessionAndTenant(
    id: string,
    trx?: Knex.Transaction
  ): Promise<JourneySessionWithUserSessionAndTenant | undefined> {
    const db = this.db(trx);
    const result = await db("journeys_session")
      .join("user_session", "journeys_session.user_session_id", "user_session.id")
      .join("tenant", "user_session.tenant_id", "tenant.id")
      .where("journeys_session.id", id)
      .select(
        "journeys_session.*",
        "user_session.id as user_session_id_fk",
        "user_session.user_id",
        "user_session.session_token",
        "user_session.tenant_id as user_session_tenant_id",
        "user_session.anonymous",
        "user_session.attrs_json as user_session_attrs_json",
        "user_session.ip",
        "user_session.user_agent",
        "user_session.created_at as user_session_created_at",
        "user_session.last_seen_at",
        "user_session.expires_at",
        "tenant.id as tenant_id",
        "tenant.slug as tenant_slug",
        "tenant.display_name as tenant_display_name",
        "tenant.plan as tenant_plan",
        "tenant.state as tenant_state",
        "tenant.version as tenant_version",
        "tenant.tenant_email",
        "tenant.ai_prefs_json",
        "tenant.country_code as tenant_country_code",
        "tenant.region_code as tenant_region_code",
        "tenant.city as tenant_city",
        "tenant.zip_code as tenant_zip_code",
        "tenant.created_at as tenant_created_at",
        "tenant.updated_at as tenant_updated_at"
      )
      .first();

    if (!result) {
      return undefined;
    }

    // Transform the flat result into structured objects
    const journey: JourneysSession = {
      id: result.id,
      entry_form_id: result.entry_form_id,
      status: result.status,
      attrs_json: result.attrs_json,
      started_at: result.started_at,
      completed_at: result.completed_at,
      user_session_id: result.user_session_id,
    };

    const userSession = {
      id: result.user_session_id_fk,
      user_id: result.user_id,
      session_token: result.session_token,
      tenant_id: result.user_session_tenant_id,
      anonymous: result.anonymous,
      attrs_json: result.user_session_attrs_json,
      ip: result.ip,
      user_agent: result.user_agent,
      created_at: result.user_session_created_at,
      last_seen_at: result.last_seen_at,
      expires_at: result.expires_at,
    };

    const tenant = {
      id: result.tenant_id,
      slug: result.tenant_slug,
      display_name: result.tenant_display_name,
      plan: result.tenant_plan,
      state: result.tenant_state,
      version: result.tenant_version,
      tenant_email: result.tenant_email,
      ai_prefs_json: result.ai_prefs_json,
      country_code: result.tenant_country_code,
      region_code: result.tenant_region_code,
      city: result.tenant_city,
      zip_code: result.tenant_zip_code,
      created_at: result.tenant_created_at,
      updated_at: result.tenant_updated_at,
    };

    return { journey, userSession, tenant };
  }

  /**
   * Retrieves a journey session by user session ID and entry form ID.
   * Useful for finding existing active journeys for a user and form combination.
   *
   * @param params - Parameters containing user_session_id, entry_form_id, and optional status
   * @param trx - Optional database transaction
   * @returns The journey session if found, undefined otherwise
   */
  async getByUserSessionAndForm(
    params: GetJourneySessionByUserSessionParams,
    trx?: Knex.Transaction
  ): Promise<JourneysSession | undefined> {
    const db = this.db(trx);
    const query = db<JourneysSession>("journeys_session")
      .where("user_session_id", params.user_session_id)
      .where("entry_form_id", params.entry_form_id);

    if (params.status) {
      query.where("status", params.status);
    }

    return query.orderBy("started_at", "desc").first();
  }

  /**
   * Retrieves a completed journey session by session ID with tenant validation.
   * This is used for linking completed journeys to user accounts.
   *
   * @param params - Parameters containing sessionId, user_session_id, and tenant_id
   * @param trx - Optional database transaction
   * @returns The completed journey session if found, undefined otherwise
   */
  async getCompletedJourneyBySession(
    params: GetCompletedJourneyBySessionParams,
    trx?: Knex.Transaction
  ): Promise<JourneysSession | undefined> {
    const db = this.db(trx);
    return db<JourneysSession>("journeys_session")
      .join("user_session", "journeys_session.user_session_id", "user_session.id")
      .where("journeys_session.id", params.journeyId)
      .where("journeys_session.status", "completed")
      .where("user_session.user_id", params.user_id)
      .where("user_session.tenant_id", params.tenant_id)
      .orderBy("journeys_session.completed_at", "desc")
      .select("journeys_session.*")
      .first();
  }

  /**
   * Retrieves session data for hash checking (id and attrs_json only).
   * This is optimized for the generateJourney cache check.
   *
   * @param id - The unique identifier for the journey session
   * @param trx - Optional database transaction
   * @returns Object with id and attrs_json if found, undefined otherwise
   */
  async getSessionForHashCheck(
    id: string,
    trx?: Knex.Transaction
  ): Promise<{ id: string; attrs_json: any } | undefined> {
    const db = this.db(trx);
    return db("journeys_session").select("id", "attrs_json").where({ id }).first();
  }

  /**
   * Creates a new journey session in the database.
   *
   * @param params - Parameters for creating the journey session
   * @param trx - Optional database transaction
   * @returns The created journey session record
   */
  async create(
    params: CreateJourneySessionParams,
    trx?: Knex.Transaction
  ): Promise<JourneysSession> {
    const db = this.db(trx);
    const [journey] = await db<JourneysSession>("journeys_session")
      .insert({
        user_session_id: params.user_session_id,
        entry_form_id: params.entry_form_id,
        attrs_json: params.attrs_json || {},
        status: "active",
        started_at: db.fn.now(),
      })
      .returning("*");
    return journey;
  }

  /**
   * Creates a new active journey session or returns an existing one if it already exists.
   * This method uses a DB-backed guard with a partial unique index to prevent race conditions
   * when multiple concurrent requests try to create sessions for the same user and form.
   *
   * The approach:
   * 1. Try to insert a new active session with ON CONFLICT DO NOTHING
   * 2. If no row was returned (conflict occurred), SELECT the existing active session
   * 3. This guarantees only one active session per user/form combination
   *
   * @param params - Parameters for creating the journey session
   * @param trx - Optional database transaction
   * @returns The journey session record (either newly created or existing)
   */
  async upsertActiveSession(
    params: CreateJourneySessionParams,
    trx?: Knex.Transaction
  ): Promise<JourneysSession> {
    const db = this.db(trx);

    const isTransaction = db.isTransaction || Boolean(trx);
    if (!isTransaction) {
      return await db.transaction(async (trx) => {
        return await this.upsertActiveSession(params, trx);
      });
    }

    // Try to insert a new active session
    // The partial unique index on (user_session_id, entry_form_id) WHERE status = 'active'
    // will prevent duplicate active sessions
    const insertResult = await db.raw(
      `
      INSERT INTO journeys_session (user_session_id, entry_form_id, attrs_json, status, started_at)
      VALUES (?, ?, ?, 'active', NOW())
      ON CONFLICT (user_session_id, entry_form_id) WHERE status = 'active' DO NOTHING
      RETURNING *
    `,
      [params.user_session_id, params.entry_form_id, JSON.stringify(params.attrs_json || {})]
    );

    // If a row was returned, we successfully created a new session
    if (insertResult.rows && insertResult.rows.length > 0) {
      return insertResult.rows[0];
    }

    // If no row was returned, another request created the session first
    // Select the existing active session with FOR UPDATE to ensure consistency
    const existingSession = await db<JourneysSession>("journeys_session")
      .where("user_session_id", params.user_session_id)
      .where("entry_form_id", params.entry_form_id)
      .where("status", "active")
      .forUpdate()
      .first();

    if (!existingSession) {
      throw new Error("Failed to create or find active journey session");
    }

    return existingSession;
  }

  /**
   * Updates the status of a journey session.
   *
   * @param id - The unique identifier for the journey session
   * @param status - The new status to set
   * @param trx - Optional database transaction
   * @returns The updated journey session record, or undefined if not found
   */
  async updateStatus(
    id: string,
    status: JourneyStatus,
    trx?: Knex.Transaction
  ): Promise<JourneysSession | undefined> {
    const db = this.db(trx);

    // Build update payload conditionally to preserve existing completion timestamps
    const updatePayload: { status: JourneyStatus; completed_at?: Date } = { status };

    // Only set completed_at when status is "completed", otherwise leave it untouched
    if (status === "completed") {
      updatePayload.completed_at = new Date();
    }

    const [updated] = await db<JourneysSession>("journeys_session")
      .where("id", id)
      .update(updatePayload)
      .returning("*");
    return updated;
  }

  /**
   * Updates the attributes JSON of a journey session.
   *
   * @param id - The unique identifier for the journey session
   * @param attrs_json - The new attributes JSON to set
   * @param trx - Optional database transaction
   * @returns The updated journey session record, or undefined if not found
   */
  async updateAttrs(
    id: string,
    attrs_json: unknown,
    trx?: Knex.Transaction
  ): Promise<JourneysSession | undefined> {
    const db = this.db(trx);
    const [updated] = await db<JourneysSession>("journeys_session")
      .where("id", id)
      .update({ attrs_json })
      .returning("*");
    return updated;
  }
}
