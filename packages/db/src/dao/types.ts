import type { Knex } from "knex";
// import type { IAdminUserDao } from "./admin_user/types";
import type { IFormDao } from "./form/types";
// import type { IFormAnswerDao } from "./form_answer/types";
import type { IFormFieldsDao } from "./form_fields/types";
import type { IJourneySessionDao } from "./journey_session/types";
// import type { IJourneysCheckpointDao } from "./journeys_checkpoint/types";
// import type { IJourneysRecommendationDao } from "./journeys_recommendation/types";
// import type { IJourneysTodoDao } from "./journeys_todo/types";
// import type { IMagicTokenDao } from "./magic_token/types";
import type { IProgramDao } from "./program/types";
// import type { IProgramDiscoveryCandidateDao } from "./program_discovery_candidate/types";
// import type { IProgramDiscoveryRunDao } from "./program_discovery_run/types";
// import type { IProgramScrapePlanDao } from "./program_scrape_plan/types";
// import type { IProgramScrapeRunDao } from "./program_scrape_run/types";
// import type { IProgramScrapeTargetDao } from "./program_scrape_target/types";
import type { ITenantDao } from "./tenant/types";
import type { ITenantBrandDao } from "./tenant_brand/types";
// import type { ITenantDomainDao } from "./tenant_domain/types";
// import type { IUserDao } from "./user/types";
// import type { IUserSessionDao } from "./user_session/types";

/**
 * Main Data Access Object interface that provides access to all DAO implementations.
 * This interface aggregates all individual DAO interfaces and provides transaction management.
 */
export interface IDao {
  /** Form data access operations */
  form: IFormDao;
  /** Form field data access operations */
  formFields: IFormFieldsDao;
  /** Journey session data access operations */
  journeySession: IJourneySessionDao;
  /** Program data access operations */
  program: IProgramDao;
  /** Tenant data access operations */
  tenant: ITenantDao;
  /** Tenant brand data access operations */
  tenantBrand: ITenantBrandDao;
  /** Run a callback in a transaction with a DAO bound to that transaction */
  withTransaction<T>(fn: (trx: Knex.Transaction, dao: IDao) => Promise<T>): Promise<T>;
  /** Set the current tenant context for multi-tenant operations */
  setTenant(tenantId: string | null): Promise<void>;
}

/**
 * Cursor-based pagination result type.
 * Used for paginated queries that return data with a cursor for the next page.
 */
export type CursorPage<T> = {
  /** Array of data items for the current page */
  data: T[];
  /** Cursor for the next page, null if this is the last page */
  nextCursor?: string | null;
};
