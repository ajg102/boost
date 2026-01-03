import { Integration, IntegrationInitializer, TenantCrmConfig } from "@boost/types";
import { Knex } from "knex";
import { decrypt } from "../../helpers/crypto";
import { toResponse } from "../../helpers/toResponse";
import { DecryptedCrmProvider, DecryptedTenantCrmConfig, IIntegrationsDao } from "./types";

export class IntegrationsDao implements IIntegrationsDao {
  constructor(private readonly k: Knex) {}

  private db(trx?: Knex.Transaction) {
    return trx ?? this.k;
  }

  async getById(id: string, trx?: Knex.Transaction): Promise<DecryptedTenantCrmConfig | undefined> {
    const db = this.db(trx);

    return db<TenantCrmConfig>("crm_provider")
      .join("tenant_crm_config", "crm_provider.id", "tenant_crm_config.crm_provider_id")
      .select<DecryptedTenantCrmConfig>(
        "tenant_crm_config.id",
        "tenant_crm_config.tenant_id",
        "tenant_crm_config.crm_provider_id",
        "tenant_crm_config.state",
        "tenant_crm_config.created_at",
        "tenant_crm_config.updated_at",
        "tenant_crm_config.expires_at",

        decrypt(db, "refresh_token"),
        decrypt(db, "access_token"),

        "crm_provider.name as provider_name"
      )
      .where("tenant_crm_config.id", id)
      .first();
  }

  async getAllConnections(
    tenantId: string,
    trx?: Knex.Transaction
  ): Promise<DecryptedTenantCrmConfig[]> {
    const db = this.db(trx);
    return db("tenant_crm_config")
      .join("crm_provider", "tenant_crm_config.crm_provider_id", "crm_provider.id")
      .where("tenant_crm_config.tenant_id", tenantId)
      .where("tenant_crm_config.state", "active")
      .select<DecryptedTenantCrmConfig[]>(
        "tenant_crm_config.id",
        "tenant_crm_config.state",
        "tenant_crm_config.created_at",
        "crm_provider.name as provider_name"
      )
      .orderBy("tenant_crm_config.created_at", "desc");
  }

  async createIntegration(payload: IntegrationInitializer, trx?: Knex.Transaction) {
    const db = this.db(trx);
    const res = await db<Integration>("integration")
      .insert(payload)
      .returning<Integration[]>("*")
      .runSafe();
    return toResponse(res);
  }

  async getAllIntegrations(tenantId: string, trx?: Knex.Transaction) {
    const db = this.db(trx);
    return db<Integration>("integration")
      .join("form", "integration.form_id", "form.id")
      .join("tenant_crm_config", "integration.crm_config_id", "tenant_crm_config.id")
      .join("crm_provider", "tenant_crm_config.crm_provider_id", "crm_provider.id")
      .where("integration.tenant_id", tenantId)
      .select<(Integration & { form_name: string; provider_name: string })[]>(
        "integration.*",
        "form.title as form_name",
        "crm_provider.name as provider_name"
      );
  }

  async getIntegrationById(
    id: string,
    trx?: Knex.Transaction
  ): Promise<(Integration & { tenant_id: string }) | undefined> {
    const db = this.db(trx);
    return db<Integration>("integration")
      .join("tenant_crm_config", "integration.crm_config_id", "tenant_crm_config.id")
      .where("integration.id", id)
      .select<(Integration & { tenant_id: string })[]>(
        "integration.*",
        "tenant_crm_config.tenant_id"
      )
      .first();
  }

  async updateIntegration(
    id: string,
    updates: Partial<Pick<Integration, "is_active" | "name" | "description" | "mappings">>,
    trx?: Knex.Transaction
  ): Promise<Integration | undefined> {
    const db = this.db(trx);
    const res = await db<Integration>("integration")
      .where("id", id)
      .update({
        ...updates,
        updated_at: new Date(),
      })
      .returning<Integration[]>("*")
      .runSafe();
    const result = toResponse(res);
    return result[0];
  }

  async deleteIntegration(id: string, trx?: Knex.Transaction): Promise<void> {
    const db = this.db(trx);
    await db<Integration>("integration").where("id", id).delete();
  }

  async getProviderByName(
    name: string,
    trx?: Knex.Transaction
  ): Promise<DecryptedCrmProvider | undefined> {
    const db = this.db(trx);
    return db<DecryptedCrmProvider>("crm_provider")
      .where("name", name)
      .select<DecryptedCrmProvider>(
        "id",
        "name",
        "client_id",
        decrypt(db, "client_secret"),
        "is_active",
        "redirect_url",
        "oauth_url",
        "api_version",
        "created_at",
        "updated_at"
      )
      .first();
  }

  async getProviderById(
    id: string,
    trx?: Knex.Transaction
  ): Promise<DecryptedCrmProvider | undefined> {
    const db = this.db(trx);
    return db<DecryptedCrmProvider>("crm_provider")
      .where("id", id)
      .select<DecryptedCrmProvider>(
        "id",
        "name",
        "client_id",
        decrypt(db, "client_secret"),
        "is_active",
        "redirect_url",
        "oauth_url",
        "api_version",
        "created_at",
        "updated_at"
      )
      .first();
  }
}
