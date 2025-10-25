import { TenantDomain } from "@boost/types";
import type { Knex } from "knex";
import type { CreateTenantDomainParams, ITenantDomainDao } from "./types";

/**
 * Data Access Object for tenant domain operations.
 * Provides methods to interact with the tenant_domain table in the database.
 */
export class TenantDomainDao implements ITenantDomainDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  /**
   * Retrieves tenant domains by tenant ID(s).
   * Returns empty array if tenant ID array is empty.
   *
   * @param tenantId - Single tenant ID or array of tenant IDs
   * @param trx - Optional database transaction
   * @returns Array of tenant domains belonging to the specified tenant(s)
   */
  async getByTenantId(
    tenantId: string | ReadonlyArray<string>,
    trx?: Knex.Transaction
  ): Promise<TenantDomain[]> {
    const db = this.db(trx);
    if (Array.isArray(tenantId) && tenantId.length === 0) {
      return [] as TenantDomain[];
    }

    const q = db<TenantDomain>("tenant_domain");
    if (Array.isArray(tenantId)) {
      q.whereIn("tenant_id", tenantId);
    } else {
      q.where("tenant_id", tenantId);
    }
    return await q;
  }

  /**
   * Creates a new tenant domain in the database.
   *
   * @param params - The parameters for creating the tenant domain
   * @param trx - Optional database transaction
   * @returns The created tenant domain record
   */
  async create(params: CreateTenantDomainParams, trx?: Knex.Transaction): Promise<TenantDomain> {
    const db = this.db(trx);
    const [tenantDomain] = await db<TenantDomain>("tenant_domain").insert(params).returning("*");
    return tenantDomain;
  }
}
