"use client";
import AddProgramDialog from "components/admin/programs/add-program-dialog";
import { Alert, AlertDescription, AlertTitle } from "components/ui/alert";
import { Apple, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

const AdminTenantProgramsLayout = ({ children }: { children: React.ReactNode }) => {
  const { tenantId, programId } = useParams<{ tenantId: string; programId: string }>();

  if (!tenantId || tenantId === "boost") {
    return <>{children}</>;
  }

  return (
    <div className="space-y-4 flex flex-col">
      {programId && (
        <Link href={`/admin/${tenantId}/programs`}>
          <span className="flex items-center gap-2">
            <ArrowLeft /> Back to All Programs
          </span>
        </Link>
      )}
      <Alert className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Apple />
          <AlertTitle>Programs</AlertTitle>
          <AlertDescription>This is where you can manage your programs.</AlertDescription>
        </div>
        <AddProgramDialog tenantId={tenantId} />
      </Alert>
      {children}
    </div>
  );
};

export default AdminTenantProgramsLayout;
