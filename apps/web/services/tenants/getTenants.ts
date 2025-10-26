import { initDao, knex } from "@boost/db";
import type { Form, ProgramCurrent, Tenant, TenantBrand } from "@boost/types";
import { tenantToTheme } from "lib/theme-config";
import { TenantThemeSchema } from "models/theme.zod";

export interface TenantWithMeta extends Tenant {
  theme: TenantThemeSchema;
  programs: ProgramCurrent[];
  forms: Form[];
  programCount: number;
  formCount: number;
}

const getTenants = async (tenantId?: string) => {
  const dao = initDao(knex());
  let tenants: Tenant[] = [];
  if (tenantId) {
    const res = await dao.tenant.getTenantById(tenantId);
    if (res) {
      tenants = [res];
    }
  } else {
    tenants = await dao.tenant.getAll();
  }
  if (tenants.length === 0) return [];

  const tenantIds = tenants.map((t) => t.id);

  const [brands, programs, forms] = await Promise.all([
    dao.tenantBrand.getByTenantId(tenantIds),
    dao.program.getByTenantId(tenantIds),
    dao.form.getByTenantId(tenantIds),
  ]);

  // 3) Index related data by tenant_id
  const brandByTenant = new Map<string, TenantBrand>();
  for (const b of brands) brandByTenant.set(b.tenant_id, b);

  const programCountByTenant = new Map<string, ProgramCurrent[]>();
  for (const p of programs) {
    const arr = programCountByTenant.get(p.tenant_id) || [];
    arr.push(p);
    programCountByTenant.set(p.tenant_id, arr);
  }

  const formCountByTenant = new Map<string, Form[]>();
  for (const f of forms) {
    const arr = formCountByTenant.get(f.tenant_id) || [];
    arr.push(f);
    formCountByTenant.set(f.tenant_id, arr);
  }

  // 4) Compose nested, API-ready payload
  const result: TenantWithMeta[] = tenants.map((t) => {
    const brand = brandByTenant.get(t.id) || null;
    return {
      ...t,
      theme: tenantToTheme(t, brand),
      programs: programCountByTenant.get(t.id) || [],
      forms: formCountByTenant.get(t.id) || [],
      programCount: programCountByTenant.get(t.id)?.length || 0,
      formCount: formCountByTenant.get(t.id)?.length || 0,
    };
  });

  return result;
};

export default getTenants;
