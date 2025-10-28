import { initDao, knex } from "@boost/db";

const getPublishedFormBySlug = async (tenantId: string, slug: string) => {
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
};

export default getPublishedFormBySlug;
