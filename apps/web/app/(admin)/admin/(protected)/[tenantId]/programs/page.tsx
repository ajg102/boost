import { initDao, knex } from "@boost/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import Link from "next/link";

const AdminProgramsPage = async ({ params }: { params: Promise<{ tenantId: string }> }) => {
  const { tenantId } = await params;
  try {
    const dao = initDao(knex());
    const programs = await dao.program.getByTenantId(tenantId);

    return (
      <Card>
        <CardHeader>
          <CardTitle>Programs</CardTitle>
          <CardDescription>Select a program to get started</CardDescription>
        </CardHeader>
        <CardContent>
          {programs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-sm">No programs found</p>
              <p className="text-xs mt-1">Create a new program to get started</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {programs.map((program) => (
                <Link
                  key={program.id}
                  href={`/admin/${tenantId}/programs/${program.program_id}`}
                  className="block"
                >
                  <Card className="h-full hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <CardTitle className="text-lg">{program.name}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">{program.summary}</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    );
  } catch (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Programs</CardTitle>
          <CardDescription>Error loading programs. Please try again later.</CardDescription>
        </CardHeader>
      </Card>
    );
  }
};

export default AdminProgramsPage;
