import { CrmProvider, Integration, IntegrationInitializer, TenantCrmConfig } from "@boost/types";
import type { Knex } from "knex";

/**
 * @warning SECURITY: Contains decrypted client_secret
 *
 * ⚠️ NEVER log, serialize, or expose values of this type:
 * - Do NOT use in console.log, logger.info, or any logging statements
 * - Do NOT include in error messages or API responses
 * - Do NOT send to client-side code
 * - Do NOT store in unencrypted storage
 *
 * This type exposes OAuth client secrets in plaintext. Handle with extreme care.
 * Only use in secure server-side contexts with proper access controls.
 */
export type DecryptedCrmProvider = Omit<CrmProvider, "client_secret"> & {
  client_secret: string;
};

/**
 * @warning SECURITY: Contains decrypted OAuth tokens
 *
 * ⚠️ NEVER log, serialize, or expose values of this type:
 * - Do NOT use in console.log, logger.info, or any logging statements
 * - Do NOT include in error messages or API responses
 * - Do NOT send to client-side code
 * - Do NOT store in unencrypted storage
 *
 * This type exposes OAuth access_token and refresh_token in plaintext.
 * These credentials must be protected at all times. Only use in secure
 * server-side contexts with proper access controls.
 */
export type DecryptedTenantCrmConfig = Omit<TenantCrmConfig, "access_token" | "refresh_token"> & {
  access_token: string;
  refresh_token: string;
  provider_name: string;
};

export interface IIntegrationsDao {
  getById(id: string, trx?: Knex.Transaction): Promise<DecryptedTenantCrmConfig | undefined>;
  getAllConnections(tenantId: string, trx?: Knex.Transaction): Promise<DecryptedTenantCrmConfig[]>;
  createIntegration(
    payload: IntegrationInitializer,
    trx?: Knex.Transaction
  ): Promise<Integration[]>;
  getAllIntegrations(
    tenantId: string,
    trx?: Knex.Transaction
  ): Promise<(Integration & { form_name: string; provider_name: string })[]>;
  getIntegrationById(
    id: string,
    trx?: Knex.Transaction
  ): Promise<(Integration & { tenant_id: string }) | undefined>;
  updateIntegration(
    id: string,
    updates: Partial<Pick<Integration, "is_active" | "name" | "description" | "mappings">>,
    trx?: Knex.Transaction
  ): Promise<Integration | undefined>;
  deleteIntegration(id: string, trx?: Knex.Transaction): Promise<void>;
  getProviderByName(
    name: string,
    trx?: Knex.Transaction
  ): Promise<DecryptedCrmProvider | undefined>;
  getProviderById(id: string, trx?: Knex.Transaction): Promise<DecryptedCrmProvider | undefined>;
}
