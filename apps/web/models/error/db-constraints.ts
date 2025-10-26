/**
 * Auto-generated database constraint error handler
 * Generated from migration files on 2025-09-27T14:26:28.089Z
 */

import { AppError } from './index';

export interface DatabaseConstraint {
  name: string;
  type: 'unique' | 'foreign_key' | 'check' | 'not_null' | 'exclusion';
  columns: string[];
  table?: string;
  referencedTable?: string;
  errorCode: string;
}

export const DATABASE_CONSTRAINTS: DatabaseConstraint[] = [
  {
    "name": "tenant_brand_tenant_unique",
    "type": "unique",
    "columns": [
      "tenant_id"
    ],
    "errorCode": "23505"
  },
  {
    "name": "program_tenant_slug_unique",
    "type": "unique",
    "columns": [
      "tenant_id",
      "slug"
    ],
    "errorCode": "23505"
  },
  {
    "name": "form_field_form_position_unique",
    "type": "unique",
    "columns": [
      "form_id",
      "position"
    ],
    "errorCode": "23505"
  },
  {
    "name": "tenant_tenant_id_fk",
    "type": "foreign_key",
    "columns": [
      "tenant_id"
    ],
    "referencedTable": "tenant",
    "errorCode": "23503"
  },
  {
    "name": "form_form_id_fk",
    "type": "foreign_key",
    "columns": [
      "form_id"
    ],
    "referencedTable": "form",
    "errorCode": "23503"
  },
  {
    "name": "form_entry_form_id_fk",
    "type": "foreign_key",
    "columns": [
      "entry_form_id"
    ],
    "referencedTable": "form",
    "errorCode": "23503"
  },
  {
    "name": "form_field_field_id_fk",
    "type": "foreign_key",
    "columns": [
      "field_id"
    ],
    "referencedTable": "form_field",
    "errorCode": "23503"
  },
  {
    "name": "program_program_id_fk",
    "type": "foreign_key",
    "columns": [
      "program_id"
    ],
    "referencedTable": "program",
    "errorCode": "23503"
  },
  {
    "name": "form_field_question_key_unique",
    "type": "unique",
    "columns": [
      "form_id",
      "question_key"
    ],
    "table": "form_field",
    "errorCode": "23505"
  },
  {
    "name": "form_one_published_per_slug",
    "type": "unique",
    "columns": [
      "tenant_id",
      "slug"
    ],
    "table": "form",
    "errorCode": "23505"
  },
  {
    "name": "form_answer_session_question_unique",
    "type": "unique",
    "columns": [
      "session_id",
      "question_key"
    ],
    "table": "form_answer",
    "errorCode": "23505"
  },
  {
    "name": "user_email_unique",
    "type": "unique",
    "columns": [
      "email"
    ],
    "errorCode": "23505"
  },
  {
    "name": "magic_token_active_unique",
    "type": "unique",
    "columns": [
      "email",
      "purpose"
    ],
    "table": "magic_token",
    "errorCode": "23505"
  },
  {
    "name": "user_user_id_fk",
    "type": "foreign_key",
    "columns": [
      "user_id"
    ],
    "referencedTable": "user",
    "errorCode": "23503"
  },
  {
    "name": "journeys_session_unique_active",
    "type": "unique",
    "columns": [
      "user_session_id",
      "entry_form_id"
    ],
    "table": "journeys_session",
    "errorCode": "23505"
  },
  {
    "name": "crm_connection_unique",
    "type": "unique",
    "columns": [
      "tenant_id",
      "provider",
      "environment"
    ],
    "errorCode": "23505"
  },
  {
    "name": "crm_object_mapping_unique",
    "type": "unique",
    "columns": [
      "connection_id",
      "local_entity"
    ],
    "errorCode": "23505"
  },
  {
    "name": "idx_tenant_domain_primary",
    "type": "unique",
    "columns": [
      "tenant_id"
    ],
    "table": "tenant_domain",
    "errorCode": "23505"
  },
  {
    "name": "idx_crm_mapping_default",
    "type": "unique",
    "columns": [
      "connection_id",
      "local_entity"
    ],
    "table": "crm_object_mapping",
    "errorCode": "23505"
  }
];

/**
 * Converts PostgreSQL constraint violations into user-facing AppError instances.
 *
 * If the provided value is not a PostgreSQL error with a recognized constraint code, the original value is re-thrown.
 *
 * @throws An AppError representing the mapped database constraint violation (conflict or bad request).
 * @throws The original error if it cannot be mapped to a known PostgreSQL constraint case.
 */
export function handleDatabaseConstraintError(error: unknown): never {
  if (!error || typeof error !== 'object' || !('code' in error)) {
    throw error;
  }
  
  const dbError = error as any;
  const constraint = dbError.constraint;
  const detail = dbError.detail || '';
  
  // Handle unique constraint violations
  if (dbError.code === '23505') {
    switch (constraint) {
      case 'tenant_brand_tenant_unique':
        throw AppError.conflict(
          'Branding settings already exist for this tenant.',
          {
            safeMessage: 'Branding settings already exist for this tenant.',
            details: { constraint, detail },
          }
        );
      case 'program_tenant_slug_unique':
        throw AppError.conflict(
          'A program with this slug already exists for this tenant. Please choose a different slug.',
          {
            safeMessage: 'A program with this slug already exists for this tenant. Please choose a different slug.',
            details: { constraint, detail },
          }
        );
      case 'form_field_form_position_unique':
        throw AppError.conflict(
          'A question at this position already exists. Please choose a different position.',
          {
            safeMessage: 'A question at this position already exists. Please choose a different position.',
            details: { constraint, detail },
          }
        );
      case 'form_field_question_key_unique':
        throw AppError.conflict(
          'A question with this key already exists in this form. Please modify the question label.',
          {
            safeMessage: 'A question with this key already exists in this form. Please modify the question label.',
            details: { constraint, detail },
          }
        );
      case 'form_one_published_per_slug':
        throw AppError.conflict(
          'A published form with this title already exists. You can only have one published form per title.',
          {
            safeMessage: 'A published form with this title already exists. You can only have one published form per title.',
            details: { constraint, detail },
          }
        );
      case 'form_answer_session_question_unique':
        throw AppError.conflict(
          'This item already exists. Please choose a different value.',
          {
            safeMessage: 'This item already exists. Please choose a different value.',
            details: { constraint, detail },
          }
        );
      case 'user_email_unique':
        throw AppError.conflict(
          'This item already exists. Please choose a different value.',
          {
            safeMessage: 'This item already exists. Please choose a different value.',
            details: { constraint, detail },
          }
        );
      case 'magic_token_active_unique':
        throw AppError.conflict(
          'This item already exists. Please choose a different value.',
          {
            safeMessage: 'This item already exists. Please choose a different value.',
            details: { constraint, detail },
          }
        );
      case 'journeys_session_unique_active':
        throw AppError.conflict(
          'This item already exists. Please choose a different value.',
          {
            safeMessage: 'This item already exists. Please choose a different value.',
            details: { constraint, detail },
          }
        );
      case 'crm_connection_unique':
        throw AppError.conflict(
          'This item already exists. Please choose a different value.',
          {
            safeMessage: 'This item already exists. Please choose a different value.',
            details: { constraint, detail },
          }
        );
      case 'crm_object_mapping_unique':
        throw AppError.conflict(
          'This item already exists. Please choose a different value.',
          {
            safeMessage: 'This item already exists. Please choose a different value.',
            details: { constraint, detail },
          }
        );
      case 'idx_tenant_domain_primary':
        throw AppError.conflict(
          'This item already exists. Please choose a different value.',
          {
            safeMessage: 'This item already exists. Please choose a different value.',
            details: { constraint, detail },
          }
        );
      case 'idx_crm_mapping_default':
        throw AppError.conflict(
          'This item already exists. Please choose a different value.',
          {
            safeMessage: 'This item already exists. Please choose a different value.',
            details: { constraint, detail },
          }
        );
      default:
        throw AppError.conflict(
          'This item already exists. Please choose a different value.',
          {
            safeMessage: 'This item already exists. Please choose a different value.',
            details: { constraint, detail },
          }
        );
    }
  }
  
  // Handle foreign key constraint violations
  if (dbError.code === '23503') {
    throw AppError.badRequest(
      'Referenced item does not exist or has been deleted.',
      {
        safeMessage: 'Referenced item does not exist or has been deleted.',
        details: { constraint: dbError.constraint, detail: dbError.detail },
      }
    );
  }
  
  // Handle check constraint violations
  if (dbError.code === '23514') {
    throw AppError.badRequest(
      'Invalid data provided. Please check your input and try again.',
      {
        safeMessage: 'Invalid data provided. Please check your input and try again.',
        details: { constraint: dbError.constraint, detail: dbError.detail },
      }
    );
  }
  
  // Handle not null constraint violations
  if (dbError.code === '23502') {
    throw AppError.badRequest(
      'Required field is missing. Please provide all required information.',
      {
        safeMessage: 'Required field is missing. Please provide all required information.',
        details: { constraint: dbError.constraint, detail: dbError.detail },
      }
    );
  }
  
  // Re-throw the original error if we can't handle it
  throw error;
}