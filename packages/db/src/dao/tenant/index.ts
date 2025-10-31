import { EMPTY_UUID } from "@boost/config";
import { Tenant, TenantPayment, TenantPaymentCurrent } from "@boost/types";
import type { Knex } from "knex";
import type { CreatePaymentParams, CreateTenantParams, ITenantDao } from "./types";

/**
 * Data Access Object for tenant operations.
 * Provides methods to interact with the tenant table in the database.
 */
export class TenantDao implements ITenantDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  /**
   * Retrieves a tenant by its slug, only if the tenant is in active state.
   *
   * @param slug - The unique slug identifier for the tenant
   * @param trx - Optional database transaction
   * @returns The tenant if found and active, undefined otherwise
   */
  async getTenantBySlug(
    slug: string,
    trx?: Knex.Transaction
  ): Promise<TenantPaymentCurrent | undefined> {
    const db = this.db(trx);
    const tenant = await db<TenantPaymentCurrent>("tenant_payment_current")
      .where("slug", slug)
      .first();
    return tenant;
  }

  /**
   * Retrieves all tenants ordered by display name.
   *
   * @param trx - Optional database transaction
   * @returns Array of all tenants
   */
  async getAll(trx?: Knex.Transaction): Promise<TenantPaymentCurrent[]> {
    const db = this.db(trx);
    const tenants = await db<TenantPaymentCurrent>("tenant_payment_current")
      .select("*")
      .whereNot("id", EMPTY_UUID)
      .orderBy("display_name");
    return tenants;
  }

  /**
   * Retrieves a tenant by its unique identifier.
   *
   * @param id - The unique identifier for the tenant
   * @param trx - Optional database transaction
   * @returns The tenant if found, undefined otherwise
   */
  async getTenantById(
    id: string,
    trx?: Knex.Transaction
  ): Promise<TenantPaymentCurrent | undefined> {
    const db = this.db(trx);
    const tenant = await db<TenantPaymentCurrent>("tenant_payment_current").where("id", id).first();
    return tenant;
  }

  /**
   * Retrieves the payment history for a tenant, ordered by valid_from descending (most recent first).
   *
   * @param tenantId - The unique identifier for the tenant
   * @param trx - Optional database transaction
   * @returns Array of payment records for the tenant
   */
  async getPaymentHistory(tenantId: string, trx?: Knex.Transaction): Promise<TenantPayment[]> {
    const db = this.db(trx);
    const payments = await db<TenantPayment>("tenant_payment")
      .where("tenant_id", tenantId)
      .orderBy("valid_from", "desc");
    return payments;
  }

  /**
   * Creates a new payment record for a tenant with SCD2 logic:
   * - Closes the current payment record (sets valid_to to now)
   * - Creates a new payment record with valid_from set to now
   *
   * @param params - Parameters for creating the payment record
   * @param trx - Optional database transaction (will create one if not provided)
   * @returns The newly created payment record
   */
  async createPayment(params: CreatePaymentParams, trx?: Knex.Transaction): Promise<TenantPayment> {
    const db = this.db(trx);
    const isTransaction = db.isTransaction || Boolean(trx);

    if (!isTransaction) {
      return await db.transaction(async (trx) => {
        return await this.createPayment(params, trx);
      });
    }

    const now = new Date();
    const validFrom = params.valid_from || now;

    // Close the current payment record (if exists)
    await db<TenantPayment>("tenant_payment")
      .where("tenant_id", params.tenant_id)
      .whereNull("valid_to")
      .update({
        valid_to: validFrom,
        updated_at: now,
      });

    // Create the new payment record
    const [newPayment] = await db<TenantPayment>("tenant_payment")
      .insert({
        tenant_id: params.tenant_id as any,
        plan: params.plan,
        state: params.state,
        subscription_id: params.subscription_id ?? null,
        payment_provider: params.payment_provider ?? null,
        billing_email: params.billing_email ?? null,
        payment_status: (params.payment_status as any) ?? null,
        current_period_start: params.current_period_start ?? null,
        current_period_end: params.current_period_end ?? null,
        canceled_at: params.canceled_at ?? null,
        trial_end: params.trial_end ?? null,
        payment_metadata: params.payment_metadata ?? {},
        valid_from: validFrom,
        valid_to: null,
        created_at: now,
        updated_at: now,
      })
      .returning("*");

    return newPayment;
  }

  /**
   * Creates a new tenant in the database.
   *
   * @param params - The parameters for creating the tenant
   * @param trx - Optional database transaction
   * @returns The created tenant record
   */
  async create(params: CreateTenantParams, trx?: Knex.Transaction): Promise<Tenant> {
    const db = this.db(trx);
    const [tenant] = await db<Tenant>("tenant").insert(params).returning("*");
    return tenant;
  }

  /**
   * Updates a tenant with the provided partial data.
   *
   * @param id - The unique identifier for the tenant to update
   * @param tenant - Partial tenant data to update
   * @param trx - Optional database transaction
   * @returns The updated tenant record, or undefined if no record was found/updated
   */
  async updateTenant(
    id: string,
    tenant: Partial<Tenant>,
    trx?: Knex.Transaction
  ): Promise<Tenant | undefined> {
    const db = this.db(trx);
    const [updated] = await db<Tenant>("tenant").where("id", id).update(tenant).returning("*");
    return updated;
  }
}
