import { FormField, FormFieldInitializer, FormFieldType, FormId } from "@boost/types";
import type { Knex } from "knex";

export interface UpdateFormFieldParams {
  position?: number;
  type?: FormFieldType;
  label?: string;
  placeholder?: string | null;
  required?: boolean;
  options?: string[] | null;
  question_key?: string;
  enable_other?: boolean;
  step?: number | null;
  min?: number | null;
  max?: number | null;
  accept?: string | null;
  locale?: string;
}

export interface CreateFormFieldParams {
  form_id: FormId;
  position: number;
  type: FormFieldType;
  label: string;
  placeholder?: string | null;
  required: boolean;
  options?: string[] | null;
  question_key: string;
  enable_other?: boolean;
  step?: number | null;
  min?: number | null;
  max?: number | null;
  accept?: string | null;
  locale?: string;
}

export interface IFormFieldsDao {
  getByFormId(formId: FormId, trx?: Knex.Transaction): Promise<FormField[]>;
  update(
    id: string,
    params: UpdateFormFieldParams,
    trx?: Knex.Transaction
  ): Promise<FormField | undefined>;
  create(params: CreateFormFieldParams, trx?: Knex.Transaction): Promise<FormField>;
  upsertMany(params: FormFieldInitializer[], trx?: Knex.Transaction): Promise<FormField[]>;
  deleteByIds(ids: string[], trx?: Knex.Transaction): Promise<number>;
}
