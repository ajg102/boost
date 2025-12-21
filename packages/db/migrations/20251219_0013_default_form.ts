import type { Knex } from "knex";

const INTAKE = [
    {
        type: "select",
        label: "What stage is your business currently in?",
        options: [
            "Idea / Concept",
            "Startup (less than 1 year)",
            "Early Stage (1–3 years)",
            "Growth Stage (3–5 years)",
            "Established (5+ years)",
        ],
        position: 1,
        required: false,
        placeholder: null,
        question_key: "what-stage-is-your-business-currently-in",
    },
    {
        type: "select",
        label: "What type of business are you building?",
        options: [
            "Technology/Software",
            "Consumer Product / Retail",
            "Service-based Business",
            "Healthcare / Life Sciences",
            "Food & Beverage",
            "Creative / Arts",
        ],
        position: 2,
        required: false,
        placeholder: null,
        question_key: "what-type-of-business-are-you-building",
    },
    {
        type: "select",
        label: "Do you currently have a team?",
        options: ["Just me (solo founder)", "2–5 team members", "6+ team members"],
        position: 3,
        required: false,
        placeholder: null,
        question_key: "do-you-currently-have-a-team",
    },
    {
        type: "select",
        label: "Have you made any sales yet?",
        options: [
            "No, pre-revenue",
            "Yes, but less than $10K",
            "Yes, between $10K–$100K",
            "Yes, over $100K",
        ],
        position: 4,
        required: false,
        placeholder: null,
        question_key: "have-you-made-any-sales-yet",
    },
    {
        type: "select",
        label: "What is your biggest challenge right now?",
        options: [
            "Finding customers/clients",
            "Access to funding/capital",
            "Building the product/service",
            "Hiring or building a team",
            "Marketing & visibility",
            "Scaling operations",
        ],
        position: 5,
        required: false,
        placeholder: null,
        question_key: "what-is-your-biggest-challenge-right-now",
    },
    {
        type: "textarea",
        label: "In your own words, what problem are you solving?",
        options: null,
        position: 6,
        required: false,
        placeholder: null,
        question_key: "in-your-own-words-what-problem-are-you-solving",
    },
    {
        type: "textarea",
        label: "Who is your target customer, and what excites you about serving them?",
        options: null,
        position: 7,
        required: false,
        placeholder: null,
        question_key: "who-is-your-target-customer-and-what-excites-you-about-serving-them",
    },
    {
        type: "textarea",
        label: "What is your plan for the next 30 days?",
        options: null,
        position: 8,
        required: false,
        placeholder: null,
        question_key: "what-is-your-plan-for-the-next-30-days",
    },
    {
        type: "textarea",
        label: "If you had 10 minutes with a mentor, what would you ask?",
        options: null,
        position: 9,
        required: false,
        placeholder: null,
        question_key: "if-you-had-10-minutes-with-a-mentor-what-would-you-ask",
    },
];

export async function up(knex: Knex) {
    await knex.schema.createTable("default_form", (t) => {
        t.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
        t.string("name").notNullable();
        t.text("description").notNullable().defaultTo("");
        t.jsonb("schema_json").notNullable().defaultTo(knex.raw(`'[]'::jsonb`));
        t.boolean("is_active").notNullable().defaultTo(true);
        t.integer("version").notNullable().defaultTo(1);
        t.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
        t.unique(["name", "version"]);
    });


    await knex("default_form").insert({
        name: "Default Intake Form",
        description: "Default Intake form for new tenants",
        schema_json: knex.raw("?::jsonb", [JSON.stringify(INTAKE)]),
    });
}

export async function down(knex: Knex) {
    await knex.schema.dropTable("default_form");
}