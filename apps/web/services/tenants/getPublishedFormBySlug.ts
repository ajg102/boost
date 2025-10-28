import { initDao, knex } from "@boost/db";

const getPublishedFormBySlug = async (tenantId: string, slug: string) => {
  try {
    const dao = initDao(knex());
    const form = await dao.form.getByVersionId(tenantId, slug);
    if (!form) {
      return null;
    }
    const questions = await dao.formFields.getByFormId(form.id);
    return {
      ...form,
      questions,
    };
  } catch (error) {
    console.error(`Failed to get published form by slug: ${slug} for tenant: ${tenantId}`, error);
    return null;
  }
};

export default getPublishedFormBySlug;
