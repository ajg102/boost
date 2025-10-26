import { EMPTY_UUID } from "@boost/config";
import { Tenant } from "@boost/types";
import type { Knex } from "knex";
import type { CreateTenantParams, ITenantDao } from "./types";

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
  async getTenantBySlug(slug: string, trx?: Knex.Transaction): Promise<Tenant | undefined> {
    const db = this.db(trx);
    const tenant = await db<Tenant>("tenant")
      .where("slug", slug)
      .andWhere("state", "active")
      .first();
    return tenant;
  }

  /**
   * Retrieves all tenants ordered by display name.
   *
   * @param trx - Optional database transaction
   * @returns Array of all tenants
   */
  async getAll(trx?: Knex.Transaction): Promise<Tenant[]> {
    const db = this.db(trx);
    const tenants = await db<Tenant>("tenant")
      .select("*")
      .whereNot("id", EMPTY_UUID)
      .orderBy("tenant.display_name");
    return tenants;
  }

  /**
   * Retrieves a tenant by its unique identifier.
   *
   * @param id - The unique identifier for the tenant
   * @param trx - Optional database transaction
   * @returns The tenant if found, undefined otherwise
   */
  async getTenantById(id: string, trx?: Knex.Transaction): Promise<Tenant | undefined> {
    const db = this.db(trx);
    const tenant = await db<Tenant>("tenant").where("id", id).first();
    return tenant;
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
