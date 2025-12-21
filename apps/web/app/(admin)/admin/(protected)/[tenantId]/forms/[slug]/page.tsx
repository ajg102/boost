import FormBuilder from "components/admin/forms/form-builder";
import { notFound } from "next/navigation";
import getForm from "services/tenants/getForm";

const AdminFormsPage = async ({
  params,
  searchParams,
}: {
  params: Promise<{ tenantId: string; slug: string }>;
  searchParams: Promise<{ v: string }>;
}) => {
  const { tenantId, slug } = await params;
  const sp = await searchParams;
  if (!sp.v) {
    return null;
  }

  const form = await getForm(tenantId, slug, sp.v);

  if (!form) {
    return notFound();
  }

  return <FormBuilder initialForm={form} />;
};

export default AdminFormsPage;
