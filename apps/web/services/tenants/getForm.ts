import { initDao, knex } from "@boost/db";
import { Form, FormField } from "@boost/types";

export interface FormWithQuestions extends Form {
  questions: FormField[];
}

const getForm = async (
  tenantId: string,
  slug: string,
  versionId: string
): Promise<FormWithQuestions | null> => {
  const dao = initDao(knex());
  const form = await dao.form.getByVersionId(tenantId, slug, versionId);
  if (!form) {
    return null;
  }
  const questions = await dao.formFields.getByFormId(form.id);
  return {
    ...form,
    questions,
  };
};

export default getForm;
