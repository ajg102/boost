import { appEnvSchema } from "@boost/config/web";
import type {
    Form,
    FormSubmission,
    Tenant,
    User,
} from "@boost/types";

export interface BuilderDataParams {
    answers: Record<string, unknown>;
    user: User;
    form: Form;
    tenant: Tenant;
    formSubmission: FormSubmission;
}

/**
 * Builds integration data object with all available data at the time of form submission.
 *
 * This function gathers form answers, user information, form metadata, and other context
 * that integrations may need when processing a form submission.
 *
 * @param journeySessionId - The journey session ID for the completed form submission
 * @param tenantId - The tenant ID
 * @returns Integration data object with answers, user info, and metadata
 */
export function buildIntegrationData(
    params: BuilderDataParams
) {
    const { answers, user, form, tenant, formSubmission } = params;

    return {
        answers,
        user: {
            id: user.id,
            firstName: user.first_name,
            lastName: user.last_name,
            name: user.name,
            email: user.email,
            image: user.image,
        },
        meta: {
            submittedAt: formSubmission.created_at,
            journeySessionId: formSubmission.journey_id ?? null,
            formSubmissionId: formSubmission.id,
            tenantId: tenant.id,
            // link to view submission in tenant dashboard - full link to the submission
            viewSubmissionUrl: 
                appEnvSchema.APP_ENV === "local"
                    ? `http://${tenant.slug}.lvh.me:3000/dashboard/submission/${formSubmission.id}`
                    : `https://${tenant.slug}/${appEnvSchema.NEXT_PUBLIC_APEX_DOMAIN}/dashboard/submission/${formSubmission.id}`,
        },
        form: {
            id: form.id,
            slug: form.slug,
            title: form.title,
            description: form.description,
            version: form.version,
        },
        tenant:
        {
            id: tenant.id,
            slug: tenant.slug,
            display_name: tenant.display_name,
        }
    };
}
