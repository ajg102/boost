import type { Knex } from "knex";
import { FormDao } from "./form";
import { FormFieldsDao } from "./form_fields";
import { IntegrationsDao } from "./integrations";
import { JourneySessionDao } from "./journey_session";
import { ProgramDao } from "./program";
import { TenantDao } from "./tenant";
import { TenantBrandDao } from "./tenant_brand";
import { UserDao } from "./user";

/**
 * Composes all DAO instances into a single object tree.
 * This function creates instances of all DAO classes with the provided database connection.
 *
 * @param db - Knex database connection instance
 * @returns Object containing all DAO instances
 */
const composeTree = (db: Knex) => {
  return {
    form: new FormDao(db),
    formFields: new FormFieldsDao(db),
    integrations: new IntegrationsDao(db),
    journeySession: new JourneySessionDao(db),
    program: new ProgramDao(db),
    tenant: new TenantDao(db),
    tenantBrand: new TenantBrandDao(db),
    user: new UserDao(db),
  } as const;
};

export default composeTree;
