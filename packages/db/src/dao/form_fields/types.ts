import { FormField, FormFieldType } from "@boost/types";
import type { Knex } from "knex";

export interface UpdateFormFieldParams {
  position?: number;
  type?: FormFieldType;
  label?: string;
  placeholder?: string | null;
  required?: boolean;
  options?: string[] | null;
  question_key?: string;
}

export interface CreateFormFieldParams {
  form_id: string;
  position: number;
  type: FormFieldType;
  label: string;
  placeholder?: string | null;
  required: boolean;
  options?: string[] | null;
  question_key: string;
}

export interface IFormFieldsDao {
  getByFormId(formId: string, trx?: Knex.Transaction): Promise<FormField[]>;
  update(
    id: string,
    params: UpdateFormFieldParams,
    trx?: Knex.Transaction
  ): Promise<FormField | undefined>;
  create(params: CreateFormFieldParams, trx?: Knex.Transaction): Promise<FormField>;
  createMany(params: CreateFormFieldParams[], trx?: Knex.Transaction): Promise<FormField[]>;
  deleteByIds(ids: string[], trx?: Knex.Transaction): Promise<number>;
}
