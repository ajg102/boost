import {
  PaymentStatus,
  Tenant,
  TenantId,
  TenantPayment,
  TenantPaymentCurrent,
  TenantPlan,
  TenantState,
} from "@boost/types";
import type { Knex } from "knex";

export interface CreateTenantParams {
  slug: string;
  display_name: string;
  plan: TenantPlan;
  state: TenantState;
  tenant_email?: string[];
  country_code: string;
  region_code: string;
  city: string;
  zip_code: string;
}

export interface CreatePaymentParams {
  tenant_id: TenantId;
  plan: TenantPlan;
  state: TenantState;
  subscription_id?: string | null;
  payment_provider?: string | null;
  billing_email?: string | null;
  payment_status?: PaymentStatus | null;
  current_period_start?: Date | null;
  current_period_end?: Date | null;
  canceled_at?: Date | null;
  trial_end?: Date | null;
  payment_metadata?: unknown | null;
  valid_from?: Date;
}

export interface ITenantDao {
  getTenantBySlug(slug: string, trx?: Knex.Transaction): Promise<TenantPaymentCurrent | undefined>;
  getAll(trx?: Knex.Transaction): Promise<TenantPaymentCurrent[]>;
  getTenantById(id: string, trx?: Knex.Transaction): Promise<TenantPaymentCurrent | undefined>;
  getPaymentHistory(tenantId: string, trx?: Knex.Transaction): Promise<TenantPayment[]>;
  createPayment(params: CreatePaymentParams, trx?: Knex.Transaction): Promise<TenantPayment>;
  create(params: CreateTenantParams, trx?: Knex.Transaction): Promise<Tenant>;
  updateTenant(
    id: string,
    tenant: Partial<Tenant>,
    trx?: Knex.Transaction
  ): Promise<Tenant | undefined>;
}
