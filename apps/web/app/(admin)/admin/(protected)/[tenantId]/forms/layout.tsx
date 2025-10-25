import AddFolderDialog from "components/admin/forms/add-folder-dialog";
import { Alert, AlertDescription, AlertTitle } from "components/ui/alert";
import { FolderOpen } from "lucide-react";

const AdminTenantFormsLayout = async ({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenantId: string }>;
}) => {
  const { tenantId } = await params;
  if (tenantId === "boost") {
    return <>{children}</>;
  }

  return (
    <div className="space-y-4 flex flex-col">
      <Alert className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FolderOpen />
          <AlertTitle>Forms</AlertTitle>
          <AlertDescription>Forms are used to collect data from your users.</AlertDescription>
        </div>
        <AddFolderDialog tenantId={tenantId} />
      </Alert>
      {children}
    </div>
  );
};

export default AdminTenantFormsLayout;
