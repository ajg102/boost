import { TenantBrand, TenantId } from "@boost/types";
import type { Knex } from "knex";
import type { CreateTenantBrandParams, ITenantBrandDao } from "./types";

/**
 * Data Access Object for tenant brand operations.
 * Provides methods to interact with the tenant_brand table in the database.
 */
export class TenantBrandDao implements ITenantBrandDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  /**
   * Retrieves tenant brand configuration by tenant ID.
   *
   * @param tenantId - Single tenant ID
   * @param trx - Optional database transaction
   * @returns The tenant brand configuration for the specified tenant, or undefined if not found
   */
  async getByTenantId(tenantId: string, trx?: Knex.Transaction): Promise<TenantBrand | undefined>;
  /**
   * Retrieves tenant brand configurations by tenant IDs.
   * Returns empty array if tenant ID array is empty.
   *
   * @param tenantId - Array of tenant IDs
   * @param trx - Optional database transaction
   * @returns Array of tenant brand configurations belonging to the specified tenants
   */
  async getByTenantId(tenantId: string[], trx?: Knex.Transaction): Promise<TenantBrand[]>;
  async getByTenantId(
    tenantId: string | string[],
    trx?: Knex.Transaction
  ): Promise<TenantBrand | TenantBrand[] | undefined> {
    const db = this.db(trx);

    if (Array.isArray(tenantId)) {
      if (tenantId.length === 0) {
        return []; // Return empty array immediately for empty tenant ID array
      }
      return await db<TenantBrand>("tenant_brand").select("*").whereIn("tenant_id", tenantId);
    } else {
      return await db<TenantBrand>("tenant_brand").select("*").where("tenant_id", tenantId).first();
    }
  }

  /**
   * Creates a new tenant brand configuration in the database.
   *
   * @param params - The parameters for creating the tenant brand
   * @param trx - Optional database transaction
   * @returns The created tenant brand record
   */
  async create(
    { tenant_id, ...params }: CreateTenantBrandParams,
    trx?: Knex.Transaction
  ): Promise<TenantBrand> {
    const db = this.db(trx);
    const [tenantBrand] = await db<TenantBrand>("tenant_brand")
      .insert({
        ...params,
        tenant_id: tenant_id as TenantId,
      })
      .returning("*");
    return tenantBrand;
  }

  /**
   * Updates tenant brand configuration for a specific tenant.
   *
   * @param tenantId - The tenant ID to update brand configuration for
   * @param tenantBrand - Partial tenant brand data to update
   * @param trx - Optional database transaction
   * @returns The updated tenant brand record, or undefined if no record was found/updated
   */
  async updateTenantBrand(
    tenantId: string,
    tenantBrand: Partial<TenantBrand>,
    trx?: Knex.Transaction
  ): Promise<TenantBrand | undefined> {
    const db = this.db(trx);
    const [updated] = await db<TenantBrand>("tenant_brand")
      .where("tenant_id", tenantId)
      .update(tenantBrand)
      .returning("*");
    return updated;
  }
}
