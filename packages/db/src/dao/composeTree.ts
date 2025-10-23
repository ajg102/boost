import type { Knex } from "knex";
// import { AdminUserDao } from "./admin_user";
// import { FormDao } from "./form";
// import { FormAnswerDao } from "./form_answer";
// import { FormFieldsDao } from "./form_fields";
// import { JourneySessionDao } from "./journey_session";
// import { JourneysCheckpointDao } from "./journeys_checkpoint";
// import { JourneysRecommendationDao } from "./journeys_recommendation";
// import { JourneysTodoDao } from "./journeys_todo";
// import { MagicTokenDao } from "./magic_token";
// import { ProgramDao } from "./program";
// import { ProgramDiscoveryCandidateDao } from "./program_discovery_candidate";
// import { ProgramDiscoveryRunDao } from "./program_discovery_run";
// import { ProgramScrapePlanDao } from "./program_scrape_plan";
// import { ProgramScrapeRunDao } from "./program_scrape_run";
// import { ProgramScrapeTargetDao } from "./program_scrape_target";
// import { TenantDao } from "./tenant";
// import { TenantBrandDao } from "./tenant_brand";
// import { TenantDomainDao } from "./tenant_domain";
// import { UserDao } from "./user";
// import { UserSessionDao } from "./user_session";

/**
 * Composes all DAO instances into a single object tree.
 * This function creates instances of all DAO classes with the provided database connection.
 *
 * @param db - Knex database connection instance
 * @returns Object containing all DAO instances
 */
const composeTree = (db: Knex) => {
  return {
    // adminUser: new AdminUserDao(db),
    // form: new FormDao(db),
    // formFields: new FormFieldsDao(db),
    // formAnswer: new FormAnswerDao(db),
    // journeySession: new JourneySessionDao(db),
    // journeysCheckpoint: new JourneysCheckpointDao(db),
    // journeysRecommendation: new JourneysRecommendationDao(db),
    // journeysTodo: new JourneysTodoDao(db),
    // magicToken: new MagicTokenDao(db),
    // program: new ProgramDao(db),
    // programDiscoveryRun: new ProgramDiscoveryRunDao(db),
    // programDiscoveryCandidate: new ProgramDiscoveryCandidateDao(db),
    // programScrapePlan: new ProgramScrapePlanDao(db),
    // programScrapeRun: new ProgramScrapeRunDao(db),
    // programScrapeTarget: new ProgramScrapeTargetDao(db),
    // tenant: new TenantDao(db),
    // tenantBrand: new TenantBrandDao(db),
    // tenantDomain: new TenantDomainDao(db),
    // user: new UserDao(db),
    // userSession: new UserSessionDao(db),
  } as const;
};

export default composeTree;
