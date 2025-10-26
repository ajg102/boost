import { knex } from "@boost/db";
import EditProgramForm from "components/admin/programs/edit-program-form";
import { Alert, AlertDescription, AlertTitle } from "components/ui/alert";

export default async function AdminProgramDetailsPage({
  params,
}: {
  params: Promise<{ tenantId: string; programId: string }>;
}) {
  const { tenantId, programId } = await params;

  try {
    const program = await knex("program").where({ id: programId, tenant_id: tenantId }).first();
    if (!program) {
      return (
        <Alert>
          <AlertTitle>Program not found</AlertTitle>
          <AlertDescription>The program you are looking for does not exist.</AlertDescription>
        </Alert>
      );
    }

    return <EditProgramForm program={program} />;
  } catch (error) {
    return (
      <Alert>
        <AlertTitle>Program not found</AlertTitle>
        <AlertDescription>The program you are looking for does not exist.</AlertDescription>
      </Alert>
    );
  }
}
