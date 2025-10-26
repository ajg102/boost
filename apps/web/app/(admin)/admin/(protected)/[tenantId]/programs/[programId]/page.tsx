import { initDao, knex } from "@boost/db";
import EditProgramForm from "components/admin/programs/edit-program-form";
import { Alert, AlertDescription, AlertTitle } from "components/ui/alert";

/**
 * Render the admin page that displays an edit form for a program or a not-found alert.
 *
 * This component fetches the program by `programId` and returns an EditProgramForm populated with the program when found.
 * If the program does not exist or an error occurs during retrieval, an alert indicating the program was not found is returned.
 *
 * @param params - A promise resolving to an object with `tenantId` and `programId`; `programId` is used to load the program
 * @returns A JSX element: the populated EditProgramForm when the program exists, otherwise an Alert stating the program was not found
 */
export default async function AdminProgramDetailsPage({
  params,
}: {
  params: Promise<{ tenantId: string; programId: string }>;
}) {
  const { programId } = await params;

  try {
    const dao = initDao(knex());
    const program = await dao.program.getById(programId);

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