/**
 * Database Seed Script
 *
 * This script creates a single demo tenant with sample data for development and testing.
 * The script is idempotent - it can be run multiple times safely without creating duplicates.
 *
 * Features:
 * - Uses deterministic values (faker.seed(123)) for consistent data generation
 * - Checks for existing records before inserting to ensure idempotency
 * - Creates a complete tenant setup including:
 *   - Tenant with branding and payment info
 *   - Default form submission statuses and settings
 *   - Demo user
 *   - Sample program and form with fields
 *   - Journey session with todos and recommendations
 *   - Founder profile and venture data
 *
 * Usage:
 *   tsx packages/db/seed/init.ts
 *   or
 *   pnpm --filter @boost/db exec tsx seed/init.ts
 */

import { faker } from "@faker-js/faker";
import { knex } from "knex";
import config from "../knexfile";

// Use a fixed seed for deterministic data generation
faker.seed(123);

const db = knex(config);

// Deterministic UUIDs for the demo tenant
const DEMO_TENANT_ID = faker.string.uuid();
const DEMO_TENANT_SLUG = "demo-tenant";
const DEMO_USER_ID = faker.string.uuid();

/**
 * Populate the database with a deterministic, idempotent demo tenant and comprehensive sample data for development and testing.
 *
 * Creates or updates a demo tenant and its related entities: branding, payment (SCD2), default form submission statuses and settings, a demo user, a sample program and program version, an intake form with fields, journey sessions with todos/recommendations/milestones, many form submissions and answers across users, tenant resources, and founder profiles with ventures and notes. Operations use a fixed faker seed for reproducibility and run inside a single transaction to ensure atomicity and idempotency.
 */
async function seed() {
  await db.transaction(async (trx) => {
    // 1. Create or get demo tenant
    let tenant = await trx("tenant").where("slug", DEMO_TENANT_SLUG).first();
    if (!tenant) {
      [tenant] = await trx("tenant")
        .insert({
          id: DEMO_TENANT_ID,
          slug: DEMO_TENANT_SLUG,
          display_name: "Demo Tenant",
          country_code: "US",
          region_code: "MI",
          city: "Detroit",
          zip_code: "48201",
          tenant_email: ["demo@example.com"],
          ai_prefs_json: {
            model_policy: { deterministic: true, temperature: 0.15 },
            recommendations: { min: 3, max: 5 },
            todos: { default_due_days: 14 },
            checkpoints: { default_target_days: 30 },
            guardrails: { forbidden_program_slugs: [] },
            pii: { strip_emails: true, strip_phones: true, strip_urls: true },
            sse: { enabled: true },
          },
        })
        .returning("*");
    } else {
      // Update tenant if it exists but use the existing ID
      await trx("tenant")
        .where("id", tenant.id)
        .update({
          display_name: "Demo Tenant",
          country_code: "US",
          region_code: "MI",
          city: "Detroit",
          zip_code: "48201",
          tenant_email: ["demo@example.com"],
          ai_prefs_json: {
            model_policy: { deterministic: true, temperature: 0.15 },
            recommendations: { min: 3, max: 5 },
            todos: { default_due_days: 14 },
            checkpoints: { default_target_days: 30 },
            guardrails: { forbidden_program_slugs: [] },
            pii: { strip_emails: true, strip_phones: true, strip_urls: true },
            sse: { enabled: true },
          },
          updated_at: trx.fn.now(),
        });
    }

    const tenantId = tenant.id;

    // 2. Create or get tenant_brand
    let tenantBrand = await trx("tenant_brand").where("tenant_id", tenantId).first();
    if (!tenantBrand) {
      [tenantBrand] = await trx("tenant_brand")
        .insert({
          tenant_id: tenantId,
          theme_json: {
            colors: {
              primary: "#3b82f6",
              secondary: "#64748b",
              accent: "#f59e0b",
              background: "#ffffff",
              foreground: "#0f172a",
              muted: "#f1f5f9",
              "muted-foreground": "#64748b",
              border: "#e2e8f0",
              input: "#ffffff",
              ring: "#3b82f6",
            },
            fonts: {
              heading: "Inter",
              body: "Inter",
            },
            borderRadius: "0.5rem",
          },
          logo_url: null,
        })
        .returning("*");
    }

    // 3. Create or get tenant_payment (SCD2)
    let tenantPayment = await trx("tenant_payment")
      .where("tenant_id", tenantId)
      .whereNull("valid_to")
      .first();
    if (!tenantPayment) {
      [tenantPayment] = await trx("tenant_payment")
        .insert({
          tenant_id: tenantId,
          plan: "pilot",
          state: "active",
          subscription_id: null,
          payment_provider: null,
          billing_email: "demo@example.com",
          payment_status: null,
          current_period_start: null,
          current_period_end: null,
          canceled_at: null,
          trial_end: null,
          payment_metadata: {},
          valid_from: trx.fn.now(),
          valid_to: null,
        })
        .returning("*");
    }

    // 4. Create or get tenant_form_submission_status (default statuses)
    const defaultStatuses = [
      {
        status: "pending",
        label: "Pending",
        description: "The form submission is pending.",
        sort_order: 100,
        is_active: true,
        is_terminal: false,
        base_color: "gray",
      },
      {
        status: "in_review",
        label: "In Review",
        description: "The form submission is in review.",
        sort_order: 200,
        is_active: true,
        is_terminal: false,
        base_color: "yellow",
      },
      {
        status: "approved",
        label: "Approved",
        description: "The form submission is approved.",
        sort_order: 300,
        is_active: true,
        is_terminal: true,
        base_color: "green",
      },
      {
        status: "rejected",
        label: "Rejected",
        description: "The form submission is rejected.",
        sort_order: 400,
        is_active: true,
        is_terminal: true,
        base_color: "red",
      },
    ];

    for (const status of defaultStatuses) {
      const existing = await trx("tenant_form_submission_status")
        .where("tenant_id", tenantId)
        .where("status", status.status)
        .first();
      if (!existing) {
        await trx("tenant_form_submission_status").insert({
          tenant_id: tenantId,
          ...status,
        });
      }
    }

    // 5. Create or get tenant_settings
    const defaultSetting = {
      tenant_id: tenantId,
      key: "submission.default_status",
      value: trx.raw("?::jsonb", [JSON.stringify("pending")]),
    };
    const existingSetting = await trx("tenant_settings")
      .where("tenant_id", tenantId)
      .where("key", "submission.default_status")
      .first();
    if (!existingSetting) {
      await trx("tenant_settings").insert(defaultSetting);
    }

    // 6. Create or get demo user
    let demoUser = await trx("user").where("email", "demo@example.com").first();
    if (!demoUser) {
      // Try by ID first in case email doesn't match
      demoUser = await trx("user").where("id", DEMO_USER_ID).first();
    }
    if (!demoUser) {
      [demoUser] = await trx("user")
        .insert({
          id: DEMO_USER_ID,
          name: "Demo User",
          email: "demo@example.com",
          email_verified: trx.fn.now(),
          is_anonymous: false,
          first_name: "Demo",
          last_name: "User",
          image: faker.image.avatar(),
        })
        .returning("*");
    }

    // 7. Create or get demo program
    let program = await trx("program").where("tenant_id", tenantId).first();
    let programVersion;
    if (!program) {
      [program] = await trx("program")
        .insert({
          tenant_id: tenantId,
        })
        .returning("*");

      [programVersion] = await trx("program_version")
        .insert({
          program_id: program.id,
          tenant_id: tenantId,
          name: "Small Business Grant Program",
          summary: "A comprehensive grant program for small businesses",
          slug: "small-business-grant",
          cost: "Free",
          tags: ["grant", "small-business", "funding"],
          duration: "6 months",
          location: "Michigan",
          deadlines: ["2024-12-31"],
          eligibility: "Small businesses with less than 50 employees",
          program_url: "https://example.com/program",
          application_url: "https://example.com/apply",
          valid_from: trx.fn.now(),
          valid_to: null,
          version: 1,
          agent_config_json: {
            available_to_agent: true,
            eligibility: { tags_any_of: [], exclude_if: [] },
            weight: 1.0,
          },
        })
        .returning("*");
    } else {
      programVersion = await trx("program_version")
        .where("program_id", program.id)
        .whereNull("valid_to")
        .first();
    }

    // 8. Create or get demo form
    let form = await trx("form")
      .where("tenant_id", tenantId)
      .where("slug", "intake")
      .where("version", 1)
      .first();
    if (!form) {
      [form] = await trx("form")
        .insert({
          tenant_id: tenantId,
          slug: "intake",
          title: "Business Intake Form",
          description: "Comprehensive business assessment to understand your needs and goals",
          version: 1,
          state: "published",
          schema_json: {},
        })
        .returning("*");
    }

    // 9. Create or get form fields
    const formFields = [
      {
        question_key: "business_name",
        position: 0,
        type: "text",
        label: "Business Name",
        placeholder: "Enter your business name",
        required: true,
      },
      {
        question_key: "industry",
        position: 1,
        type: "select",
        label: "Industry",
        placeholder: "Select your industry",
        required: true,
        options: ["Technology", "Healthcare", "Retail", "Manufacturing", "Other"],
      },
      {
        question_key: "revenue",
        position: 2,
        type: "currency",
        label: "Annual Revenue",
        placeholder: "Enter annual revenue",
        required: false,
      },
    ];

    for (const field of formFields) {
      const existing = await trx("form_field")
        .where("form_id", form.id)
        .where("question_key", field.question_key)
        .first();
      if (!existing) {
        await trx("form_field").insert({
          form_id: form.id,
          ...field,
        });
      }
    }

    // 10. Create or get journey session
    let journeySession = await trx("journey_session")
      .where("tenant_id", tenantId)
      .where("user_id", demoUser.id)
      .where("entry_form_id", form.id)
      .where("status", "active")
      .first();
    if (!journeySession) {
      [journeySession] = await trx("journey_session")
        .insert({
          tenant_id: tenantId,
          user_id: demoUser.id,
          entry_form_id: form.id,
          status: "active",
          attrs_json: {},
          started_at: trx.fn.now(),
          completed_at: null,
        })
        .returning("*");
    }

    // 11. Create or get journey todo
    const existingTodo = await trx("journey_todo")
      .where("journey_session_id", journeySession.id)
      .where("title", "Complete business profile")
      .first();
    if (!existingTodo) {
      await trx("journey_todo").insert({
        journey_session_id: journeySession.id,
        tenant_id: tenantId,
        rank: 0,
        title: "Complete business profile",
        description: "Fill out your business information",
        status: "pending",
        due_at: null,
        meta_json: {},
      });
    }

    // 12. Create or get journey recommendation
    if (programVersion) {
      const existingRec = await trx("journey_recommendation")
        .where("journey_session_id", journeySession.id)
        .where("program_id", programVersion.program_id)
        .first();
      if (!existingRec) {
        await trx("journey_recommendation").insert({
          journey_session_id: journeySession.id,
          tenant_id: tenantId,
          program_id: programVersion.program_id,
          rank: 0,
          score: 0.85,
          title: programVersion.name,
          summary: programVersion.summary,
          reasons_json: {
            reasons: ["Matches your industry", "Eligible for your business size"],
          },
        });
      }
    }

    // 15. Create or get founder profile
    let founderProfile = await trx("founder_profile")
      .where("tenant_id", tenantId)
      .where("user_id", demoUser.id)
      .first();
    if (!founderProfile) {
      [founderProfile] = await trx("founder_profile")
        .insert({
          tenant_id: tenantId,
          user_id: demoUser.id,
          gender: "prefer_not_to_say",
          ethnicity: null,
          education: "bachelors",
          country_code: "US",
          region_code: "MI",
          city: "Detroit",
          zip_code: "48201",
          address: null,
          phone_number: null,
          date_of_birth: null,
        })
        .returning("*");
    }

    // 14. Create or get founder venture
    let founderVenture = await trx("founder_venture")
      .where("founder_id", founderProfile.id)
      .first();
    if (!founderVenture) {
      [founderVenture] = await trx("founder_venture")
        .insert({
          tenant_id: tenantId,
          founder_id: founderProfile.id,
          name: "Demo Business Inc.",
          description: "A demo business for testing purposes",
          website_url: "https://demo.example.com",
          industry: "Technology/Software",
          industry_category: "SaaS",
          business_type: "B2B SaaS",
          company_stage: "startup",
          company_size: "2-5",
          revenue_range: "0-10k",
          funding_stage: "bootstrapped",
          funding_amount_range: "0-50k",
          country_code: "US",
          region_code: "MI",
          city: "Detroit",
          revenue_model: "subscription",
          customer_count_range_min: 0,
          customer_count_range_max: 10,
          has_traction: false,
          traction_description: null,
          founded_year: new Date("2024-01-01"),
        })
        .returning("*");
    }

    // 15. Create additional users for form submissions and founder profiles
    const additionalUsers: Array<{
      id: string;
      email: string;
      name: string;
      first_name: string;
      last_name: string;
    }> = [];
    for (let i = 0; i < 25; i++) {
      faker.seed(123 + i); // Deterministic seed per user
      const email = `user${i + 1}@demo.example.com`;
      let user = await trx("user").where("email", email).first();
      if (!user) {
        const firstName = faker.person.firstName();
        const lastName = faker.person.lastName();
        [user] = await trx("user")
          .insert({
            name: `${firstName} ${lastName}`,
            email: email,
            email_verified: trx.fn.now(),
            is_anonymous: false,
            first_name: firstName,
            last_name: lastName,
            image: faker.image.avatar(),
          })
          .returning("*");
      }
      additionalUsers.push({
        id: user.id,
        email: user.email!,
        name: user.name || `${user.first_name} ${user.last_name}`,
        first_name: user.first_name || "",
        last_name: user.last_name || "",
      });
    }
    faker.seed(123); // Reset seed

    // 16. Create multiple form submissions with various statuses
    const statuses = ["pending", "in_review", "approved", "rejected"];
    const formSubmissions: Array<{ id: string; user_id: string }> = [];

    // Get form fields for creating answers
    const fields = await trx("form_field").where("form_id", form.id).orderBy("position");

    for (let i = 0; i < 75; i++) {
      faker.seed(123 + i);
      const user = additionalUsers[i % additionalUsers.length];
      const status = statuses[i % statuses.length];
      const createdAt = faker.date.past({ years: 1 });

      // Create journey session first (completed) - one per submission
      // Use a deterministic approach: check if submission already exists first
      let submission = await trx("form_submission")
        .where("tenant_id", tenantId)
        .where("form_id", form.id)
        .where("user_id", user.id)
        .where("created_at", ">=", new Date(createdAt.getTime() - 1000)) // Within 1 second
        .where("created_at", "<=", new Date(createdAt.getTime() + 1000))
        .first();

      let journeySession;
      if (submission && submission.journey_id) {
        // Get existing journey session
        journeySession = await trx("journey_session").where("id", submission.journey_id).first();
      } else {
        // Create new journey session for this submission
        const [newSession] = await trx("journey_session")
          .insert({
            tenant_id: tenantId,
            user_id: user.id,
            entry_form_id: form.id,
            status: "completed",
            attrs_json: {},
            started_at: createdAt,
            completed_at: createdAt,
          })
          .returning("*");
        journeySession = newSession;
      }

      if (!submission) {
        [submission] = await trx("form_submission")
          .insert({
            tenant_id: tenantId,
            form_id: form.id,
            user_id: user.id,
            journey_id: journeySession.id,
            metadata: trx.raw("?::jsonb", [
              JSON.stringify({
                journey_session_id: journeySession.id,
              }),
            ]),
            created_at: createdAt,
          })
          .returning("*");
      }

      formSubmissions.push({ id: submission.id, user_id: user.id });

      // Create form answers with correct formatting
      for (const field of fields) {
        const existingAnswer = await trx("form_answer")
          .where("journey_session_id", journeySession.id)
          .where("question_key", field.question_key)
          .first();

        if (!existingAnswer) {
          faker.seed(123 + i + field.position * 100); // Deterministic per field
          let valueJson: any = {};
          let optionKey: string | null = null;
          let optionLabel: string | null = null;

          if (field.type === "text" || field.type === "textarea") {
            const text = faker.company.name();
            valueJson = { text, normalized: text.toLowerCase() };
          } else if (field.type === "email") {
            const text = faker.internet.email().toLowerCase();
            valueJson = { text, normalized: text };
          } else if (field.type === "select" || field.type === "radio") {
            const options = field.options || [];
            const selectedOption =
              options.length > 0
                ? options[Math.floor((i + field.position) % options.length)]
                : "Other";
            optionKey = selectedOption;
            optionLabel = selectedOption;
            valueJson = { selected: [selectedOption] };
          } else if (field.type === "currency") {
            const amount = faker.finance.amount({ min: 10000, max: 1000000, dec: 2 });
            valueJson = { raw: parseFloat(amount) };
          } else if (field.type === "checkbox" || field.type === "multiselect") {
            const options = field.options || [];
            const selected = options.slice(0, Math.min(2, options.length));
            valueJson = { selected };
          } else {
            // Default fallback
            valueJson = { raw: faker.lorem.word() };
          }

          await trx("form_answer").insert({
            tenant_id: tenantId,
            form_id: form.id,
            field_id: field.id,
            question_key: field.question_key,
            field_type: field.type,
            field_label_snapshot: field.label,
            option_key: optionKey,
            option_label_snapshot: optionLabel,
            value_json: valueJson,
            journey_session_id: journeySession.id,
            created_at: createdAt,
          });
        }
      }

      // Create journey recommendations (3-5 per journey)
      faker.seed(123 + i);
      const recCount = 3 + (i % 3); // 3, 4, or 5 recommendations
      const existingRecs = await trx("journey_recommendation").where(
        "journey_session_id",
        journeySession.id
      );

      if (existingRecs.length < recCount && programVersion) {
        for (let r = existingRecs.length; r < recCount; r++) {
          faker.seed(123 + i + r * 1000);
          await trx("journey_recommendation").insert({
            journey_session_id: journeySession.id,
            tenant_id: tenantId,
            program_id: programVersion.program_id,
            rank: r,
            score: parseFloat(faker.number.float({ min: 0.7, max: 0.95 }).toFixed(2)), // 0.70 - 0.95
            title: `${programVersion.name} - Option ${r + 1}`,
            summary: faker.lorem.sentence(),
            reasons_json: trx.raw("?::jsonb", [
              JSON.stringify({
                reasons: [
                  faker.helpers.arrayElement([
                    "Matches your industry",
                    "Eligible for your business size",
                    "Aligned with your goals",
                    "Strong fit based on your profile",
                  ]),
                  faker.helpers.arrayElement([
                    "Good funding amount",
                    "Flexible requirements",
                    "Fast application process",
                  ]),
                ],
              }),
            ]),
            created_at: createdAt,
          });
        }
      }

      // Create journey milestones (2-4 per journey)
      faker.seed(123 + i);
      const milestoneCount = 2 + (i % 3); // 2, 3, or 4 milestones
      const milestoneStates: Array<"proposed" | "approved" | "rejected" | "completed"> = [
        "proposed",
        "approved",
        "completed",
      ];
      const existingMilestones = await trx("journey_milestone").where(
        "journey_session_id",
        journeySession.id
      );

      if (existingMilestones.length < milestoneCount) {
        for (let m = existingMilestones.length; m < milestoneCount; m++) {
          faker.seed(123 + i + m * 1000);
          const state = milestoneStates[m % milestoneStates.length];
          const targetAt = new Date(createdAt);
          targetAt.setDate(targetAt.getDate() + 30 * (m + 1)); // 30, 60, 90 days out

          await trx("journey_milestone").insert({
            journey_session_id: journeySession.id,
            tenant_id: tenantId,
            title: faker.helpers.arrayElement([
              "Complete application",
              "Submit required documents",
              "Attend orientation session",
              "Meet with program coordinator",
              "Finalize business plan",
              "Secure funding commitment",
            ]),
            summary: faker.lorem.sentence(),
            state: state,
            target_at: targetAt,
            payload_json: trx.raw("?::jsonb", [JSON.stringify({})]),
            created_at: createdAt,
          });
        }
      }

      // Create journey todos (3-6 per journey)
      faker.seed(123 + i);
      const todoCount = 3 + (i % 4); // 3, 4, 5, or 6 todos
      const todoStatuses: Array<"pending" | "in_progress" | "done"> = [
        "pending",
        "in_progress",
        "done",
      ];
      const existingTodos = await trx("journey_todo").where(
        "journey_session_id",
        journeySession.id
      );

      if (existingTodos.length < todoCount) {
        for (let t = existingTodos.length; t < todoCount; t++) {
          faker.seed(123 + i + t * 1000);
          const todoStatus = todoStatuses[t % todoStatuses.length];
          const dueAt = new Date(createdAt);
          dueAt.setDate(dueAt.getDate() + 7 * (t + 1)); // 7, 14, 21 days out

          await trx("journey_todo").insert({
            journey_session_id: journeySession.id,
            tenant_id: tenantId,
            rank: t,
            title: faker.helpers.arrayElement([
              "Review program requirements",
              "Gather financial documents",
              "Prepare business pitch",
              "Update business plan",
              "Schedule consultation call",
              "Complete eligibility checklist",
            ]),
            description: faker.lorem.sentence(),
            status: todoStatus,
            due_at: todoStatus === "done" ? null : dueAt,
            meta_json: trx.raw("?::jsonb", [JSON.stringify({})]),
            created_at: createdAt,
          });
        }
      }

      // Create form submission status
      const existingStatus = await trx("form_submission_status")
        .where("form_submission_id", submission.id)
        .whereNull("valid_to")
        .first();

      if (!existingStatus) {
        await trx("form_submission_status").insert({
          form_submission_id: submission.id,
          status: status,
          performed_by_user_id: demoUser.id, // Using demo user as the reviewer
          performed_at: createdAt,
          valid_from: createdAt,
          valid_to: null,
        });
      }
    }
    faker.seed(123); // Reset seed

    // 17. Create tenant resources (lots of them with external URLs)
    const resourceTypes: Array<
      "template" | "video" | "article" | "course" | "tool" | "document" | "other"
    > = ["template", "video", "article", "course", "tool", "document", "other"];
    const resourceTitles = [
      "Business Plan Template",
      "Pitch Deck Guide",
      "Financial Modeling Tutorial",
      "Marketing Strategy Playbook",
      "Customer Discovery Framework",
      "Product Development Roadmap",
      "Sales Process Template",
      "HR Handbook Template",
      "Legal Checklist for Startups",
      "Fundraising Guide",
      "Growth Hacking Techniques",
      "SEO Best Practices",
      "Social Media Strategy",
      "Content Marketing Guide",
      "Email Marketing Templates",
      "Customer Success Playbook",
      "Onboarding Checklist",
      "Product Launch Guide",
      "Partnership Agreement Template",
      "NDA Template",
      "Term Sheet Guide",
      "Cap Table Template",
      "Valuation Calculator",
      "Market Research Framework",
      "Competitive Analysis Template",
      "User Research Guide",
      "A/B Testing Playbook",
      "Analytics Dashboard Setup",
      "CRM Implementation Guide",
      "Project Management Templates",
      "Agile Development Guide",
      "Design System Documentation",
      "API Documentation Template",
      "Technical Architecture Guide",
      "Security Best Practices",
      "Compliance Checklist",
      "Data Privacy Guide",
      "International Expansion Guide",
      "Remote Team Management",
      "Culture Building Playbook",
    ];

    for (let i = 0; i < 40; i++) {
      faker.seed(123 + i);
      const title = resourceTitles[i] || faker.company.buzzPhrase();
      const type = resourceTypes[i % resourceTypes.length];
      const isFeatured = i < 10; // First 10 are featured
      const isPublic = i % 3 === 0; // Every 3rd is public

      const existingResource = await trx("tenant_resource")
        .where("tenant_id", tenantId)
        .where("title", title)
        .first();

      if (!existingResource) {
        await trx("tenant_resource").insert({
          tenant_id: tenantId,
          title: title,
          description: faker.lorem.paragraph(),
          tags: faker.helpers.arrayElements(
            [
              "startup",
              "business",
              "marketing",
              "sales",
              "product",
              "finance",
              "legal",
              "hr",
              "tech",
            ],
            { min: 2, max: 5 }
          ),
          type: type,
          external_url: `https://example.com/resources/${type}/${i + 1}`,
          s3_key: null,
          s3_url: null,
          file_name: null,
          mime_type: null,
          file_size_bytes: null,
          is_public: isPublic,
          is_featured: isFeatured,
          is_archived: false,
          created_by_user_id: demoUser.id,
          updated_by_user_id: demoUser.id,
        });
      }
    }
    faker.seed(123); // Reset seed

    // 18. Create many founder profiles with demographics, ventures, and notes
    const genders = ["male", "female", "non_binary", "prefer_not_to_say", null];
    const ethnicities = [
      "white",
      "black_or_african_american",
      "hispanic_or_latino",
      "asian",
      "native_american",
      "pacific_islander",
      "other",
      null,
    ];
    const educations = [
      "high_school",
      "some_college",
      "associates",
      "bachelors",
      "masters",
      "doctorate",
      "other",
      null,
    ];
    const companyStages = ["idea", "startup", "early_stage", "growth", "established"];
    const companySizes = ["solo", "2-5", "6-10", "11-50", "50+"];
    const revenueRanges = ["0-10k", "10k-50k", "50k-100k", "100k-500k", "500k+"];
    const fundingStages = ["bootstrapped", "pre_seed", "seed", "series_a", "series_b+"];

    const founderProfiles: Array<{ id: string; user_id: string }> = [];

    for (let i = 0; i < 25; i++) {
      faker.seed(123 + i);
      const user = additionalUsers[i % additionalUsers.length];
      const city = faker.location.city();
      const state = faker.location.state({ abbreviated: true });

      let founderProfile = await trx("founder_profile")
        .where("tenant_id", tenantId)
        .where("user_id", user.id)
        .first();

      if (!founderProfile) {
        [founderProfile] = await trx("founder_profile")
          .insert({
            tenant_id: tenantId,
            user_id: user.id,
            gender: genders[i % genders.length],
            ethnicity: ethnicities[i % ethnicities.length],
            education: educations[i % educations.length],
            country_code: "US",
            region_code: state,
            city: city,
            zip_code: faker.location.zipCode(),
            address: faker.location.streetAddress(),
            phone_number: faker.phone.number(),
            date_of_birth: faker.date.birthdate({ min: 25, max: 65, mode: "age" }),
          })
          .returning("*");
      }

      founderProfiles.push({ id: founderProfile.id, user_id: user.id });

      // Create 1-2 ventures per founder
      faker.seed(123 + i); // Deterministic seed for this founder
      const ventureCount = i % 3 === 0 ? 2 : 1;
      const existingVentures = await trx("founder_venture").where("founder_id", founderProfile.id);

      if (existingVentures.length < ventureCount) {
        for (let v = existingVentures.length; v < ventureCount; v++) {
          faker.seed(123 + i + v * 1000); // Deterministic seed per venture
          await trx("founder_venture").insert({
            tenant_id: tenantId,
            founder_id: founderProfile.id,
            name: `${faker.company.name()} ${v > 0 ? `(${v + 1})` : ""}`,
            description: faker.company.catchPhrase(),
            website_url: faker.internet.url(),
            industry: faker.helpers.arrayElement([
              "Technology/Software",
              "Healthcare",
              "Retail",
              "Manufacturing",
              "Finance",
              "Education",
            ]),
            industry_category: faker.helpers.arrayElement([
              "SaaS",
              "E-commerce",
              "B2B",
              "B2C",
              "Marketplace",
            ]),
            business_type: faker.helpers.arrayElement([
              "B2B SaaS",
              "E-commerce",
              "Marketplace",
              "Service",
            ]),
            company_stage: companyStages[i % companyStages.length],
            company_size: companySizes[i % companySizes.length],
            revenue_range: revenueRanges[i % revenueRanges.length],
            funding_stage: fundingStages[i % fundingStages.length],
            funding_amount_range: revenueRanges[i % revenueRanges.length],
            country_code: "US",
            region_code: state,
            city: city,
            revenue_model: faker.helpers.arrayElement([
              "subscription",
              "one-time",
              "marketplace",
              "advertising",
            ]),
            customer_count_range_min: faker.number.int({ min: 0, max: 100 }),
            customer_count_range_max: faker.number.int({ min: 100, max: 1000 }),
            has_traction: i % 2 === 0,
            traction_description: i % 2 === 0 ? faker.lorem.sentence() : null,
            founded_year: faker.date.past({ years: 5 }),
          });
        }
      }

      // Create 2-5 notes per founder profile
      faker.seed(123 + i); // Deterministic seed for this founder
      const noteCount = 2 + (i % 4); // Deterministic: 2, 3, 4, or 5 notes
      const existingNotes = await trx("founder_note")
        .where("founder_profile_id", founderProfile.id)
        .where("created_by_user_id", demoUser.id);

      if (existingNotes.length < noteCount) {
        for (let n = existingNotes.length; n < noteCount; n++) {
          faker.seed(123 + i + n * 1000); // Deterministic seed per note
          const noteText = faker.lorem.paragraphs(faker.number.int({ min: 1, max: 3 }));
          const createdAt = faker.date.past({ years: 0.5 });

          const contentJson = {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: noteText }],
              },
            ],
          };
          const tagsArray = faker.helpers.arrayElements(
            ["important", "follow-up", "review", "meeting"],
            {
              min: 0,
              max: 2,
            }
          );

          await trx("founder_note").insert({
            tenant_id: tenantId,
            founder_profile_id: founderProfile.id,
            created_by_user_id: demoUser.id,
            content_json: trx.raw("?::jsonb", [JSON.stringify(contentJson)]),
            plain_text: noteText,
            mentions_json: trx.raw("?::jsonb", [JSON.stringify([])]),
            attachments_json: trx.raw("?::jsonb", [JSON.stringify([])]),
            parent_note_id: null,
            root_note_id: null,
            depth: 0,
            note_type: "note",
            tags_json: trx.raw("?::jsonb", [JSON.stringify(tagsArray)]),
            created_at: createdAt,
            updated_at: createdAt,
          });
        }
      }
    }
    faker.seed(123); // Reset seed

    console.log("✅ Seed completed successfully!");
    console.log(`   Tenant: ${tenant.slug} (${tenant.id})`);
    console.log(`   Users: ${additionalUsers.length + 1} total`);
    console.log(`   Form Submissions: ${formSubmissions.length}`);
    console.log(`   Tenant Resources: 40`);
    console.log(`   Founder Profiles: ${founderProfiles.length}`);
  });
}

seed()
  .then(() => {
    console.log("Seed script finished");
    return db.destroy();
  })
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error("Seed script failed:", error);
    db.destroy().finally(() => {
      process.exit(1);
    });
  });