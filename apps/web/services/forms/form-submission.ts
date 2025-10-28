import { knex } from "@boost/db";
import type {
  Form,
  FormAnswer,
  FormAnswerInitializer,
  FormField,
  FormId,
  JourneySession,
  JourneySessionId,
  TenantId,
} from "@boost/types";
import type { Knex } from "knex";
import { AppError, ok } from "models/error";

export interface FormSubmissionRequest {
  action: "save" | "next" | "prev" | "complete";
  currentKey?: string | null;
  value?: any;
  optionKey?: string | null;
  formVersion?: number;
  journeySessionId: string;
}

export interface FormSubmissionResponse {
  success: boolean;
  data?: {
    navigate?: { to: string; atStart?: boolean };
    completed?: boolean;
    sessionId?: string;
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface FormFieldWithKey extends FormField {
  question_key: string;
}

export interface FormWithFields extends Form {
  fields: FormFieldWithKey[];
}

export class FormSubmissionService {
  /**
   * Main entry point for form submissions
   */
  async submitForm(
    tenantId: string,
    journeySessionId: string,
    formSlug: string,
    request: FormSubmissionRequest
  ) {
    try {
      const db = knex();
      const result = await db.transaction(async (trx) => {
        // 1. Validate and get form data
        const form = await this.getFormWithFields(trx, tenantId, formSlug, request.formVersion);

        if (!form) {
          throw AppError.notFound("Form not found");
        }

        // 3. Get navigation context
        const navigation = this.getNavigationContext(request.currentKey ?? null, form.fields);

        // 4. Save answer if provided
        if (request.value !== undefined && navigation.current) {
          const field = form.fields.find((f) => f.question_key === navigation.current)!;
          await this.saveAnswer(trx, {
            tenantId,
            journeySessionId,
            form,
            field,
            value: request.value,
            optionKey: request.optionKey,
          });
        }

        // 5. Handle action-specific logic
        return await this.handleAction(trx, tenantId, journeySessionId, request.action, navigation);
      });

      return ok(result);
    } catch (error) {
      console.error("Form submission error:", error);
      if (error instanceof AppError) {
        throw error;
      }
      throw AppError.internal("Form submission failed", { cause: error });
    }
  }

  /**
   * Get form with fields using Knex query builder
   */
  private async getFormWithFields(
    trx: Knex.Transaction,
    tenantId: string,
    formSlug: string,
    version?: number
  ): Promise<FormWithFields | null> {
    const formQuery = trx<Form>("form")
      .select("*")
      .where("tenant_id", tenantId)
      .where("slug", formSlug);

    if (version) {
      formQuery.where("version", version);
    } else {
      formQuery.where("state", "published");
    }

    const form = await formQuery.first();
    if (!form) return null;

    const fields = await trx<FormFieldWithKey>("form_field")
      .select("*")
      .where("form_id", form.id)
      .orderBy("position", "asc");

    return { ...form, fields };
  }

  /**
   * Ensure session exists and update entry form if needed
   */
  private async ensureSession(
    trx: Knex.Transaction,
    sessionId: string,
    tenantId: string,
    formId: string,
    userId?: string
  ): Promise<void> {
    // Check if session exists and belongs to tenant via user_session
    const journeySession = await trx<JourneySession>("journey_session")
      .select("journey_session.id", "journey_session.entry_form_id", "journey_session.user_id")
      .where("journey_session.id", sessionId)
      .where("journey_session.tenant_id", tenantId)
      .where("journey_session.user_id", userId)
      .first();

    if (!journeySession) {
      throw AppError.notFound("Session not found");
    }

    // Additional security: validate that the journey session belongs to the authenticated user
    if (userId && journeySession.user_id !== userId) {
      throw AppError.forbidden("Session access denied");
    }

    // Update entry form if not set
    if (!journeySession.entry_form_id) {
      await trx<JourneySession>("journey_session")
        .where("id", journeySession.id)
        .update({ entry_form_id: formId as FormId });
    }
  }

  /**
   * Get navigation context for current step
   */
  private getNavigationContext(
    currentKey: string | null,
    fields: FormFieldWithKey[]
  ): {
    current: string | null;
    next: string | null;
    prev: string | null;
    index: number;
  } {
    if (!fields.length) {
      return { current: null, next: null, prev: null, index: -1 };
    }

    const index = currentKey ? fields.findIndex((f) => f.question_key === currentKey) : -1;

    const next = fields[index + 1]?.question_key ?? (index === -1 ? fields[0].question_key : null);
    const prev = index > 0 ? fields[index - 1].question_key : null;
    const current = index >= 0 ? fields[index].question_key : null;

    return { current, next, prev, index };
  }

  /**
   * Save form answer with proper normalization
   */
  private async saveAnswer(
    trx: Knex.Transaction,
    params: {
      tenantId: string;
      journeySessionId: string;
      form: Form;
      field: FormFieldWithKey;
      value: any;
      optionKey?: string | null;
    }
  ): Promise<void> {
    const normalized = this.normalizeAnswer(params.field, params.value, params.optionKey);

    await trx<FormAnswer>("form_answer")
      .insert({
        tenant_id: params.tenantId as TenantId,
        form_id: params.form.id,
        field_id: params.field.id,
        question_key: params.field.question_key,
        field_label_snapshot: params.field.label,
        option_key: normalized.optionKey,
        option_label_snapshot: normalized.optionLabel,
        value_json: normalized.valueJson,
        field_type: params.field.type,
        journey_session_id: params.journeySessionId as JourneySessionId,
      } as FormAnswerInitializer)
      .onConflict(
        trx.raw(`(journey_session_id, question_key) WHERE journey_session_id IS NOT NULL`)
      )
      .merge({
        field_label_snapshot: params.field.label,
        option_key: normalized.optionKey,
        option_label_snapshot: normalized.optionLabel,
        value_json: normalized.valueJson,
        created_at: trx.fn.now(), // Update timestamp on conflict
      });
  }

  /**
   * Normalize form answer data based on field type
   */
  private normalizeAnswer(
    field: FormFieldWithKey,
    value: any,
    optionKey?: string | null
  ): {
    optionKey: string | null;
    optionLabel: string | null;
    valueJson: any;
  } {
    const type = field.type;
    const toArray = (v: any) => (Array.isArray(v) ? v : v == null ? [] : [v]).map(String);

    switch (type) {
      case "text":
      case "textarea": {
        const text = (value ?? "").toString().trim();
        return {
          optionKey: null,
          optionLabel: null,
          valueJson: { text, normalized: text.toLowerCase() },
        };
      }

      case "email": {
        const text = (value ?? "").toString().trim().toLowerCase();
        return {
          optionKey: null,
          optionLabel: null,
          valueJson: { text, normalized: text },
        };
      }

      case "select":
      case "radio": {
        if (value && typeof value === "object" && "other" in value) {
          const other = (value as any).other?.toString() ?? "";
          return {
            optionKey: null,
            optionLabel: null,
            valueJson: { selected: [], other },
          };
        }
        const key = Array.isArray(value) ? String(value[0] ?? "") : String(value ?? "");
        return {
          optionKey: key || null,
          optionLabel: optionKey ?? (key || null),
          valueJson: { selected: key ? [key] : [] },
        };
      }

      case "multiselect":
      case "checkbox": {
        const selected = Array.from(new Set(toArray(value))).filter(Boolean);
        return {
          optionKey: null,
          optionLabel: null,
          valueJson: { selected },
        };
      }

      default: {
        return {
          optionKey: null,
          optionLabel: null,
          valueJson: { raw: value },
        };
      }
    }
  }

  /**
   * Handle specific form actions
   */
  private async handleAction(
    trx: Knex.Transaction,
    tenantId: string,
    journeySessionId: string,
    action: string,
    navigation: { current: string | null; next: string | null; prev: string | null; index: number }
  ) {
    switch (action) {
      case "prev": {
        if (!navigation.prev) {
          return {
            navigate: { to: navigation.current ?? "", atStart: true },
          };
        }

        return { navigate: { to: navigation.prev } };
      }

      case "complete": {
        await this.completeSession(trx, journeySessionId, tenantId);
        return { completed: true };
      }

      case "next":
      case "save": {
        if (navigation.next) {
          return { navigate: { to: navigation.next } };
        }

        // No next step, complete the form
        await this.completeSession(trx, journeySessionId, tenantId);
        return { completed: true };
      }

      default: {
        throw AppError.badRequest(`Unknown action: ${action}`);
      }
    }
  }

  /**
   * Complete the journey session
   */
  private async completeSession(
    trx: Knex.Transaction,
    journeySessionId: string,
    tenantId: string
  ): Promise<void> {
    await trx<JourneySession>("journey_session")
      .where("id", journeySessionId)
      .where("tenant_id", tenantId)
      .update({
        status: "completed",
        completed_at: trx.fn.now(),
      });
  }
}

// Export singleton instance
export const formSubmissionService = new FormSubmissionService();
