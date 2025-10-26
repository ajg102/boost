import { Alert, AlertDescription, AlertTitle } from "components/ui/alert";

interface AdminCRMPageProps {
  params: Promise<{ tenantId: string }>;
}

const AdminCRMPage = async ({ params }: AdminCRMPageProps) => {
  return (
    <div className="space-y-6">
      <Alert variant="destructive">
        <AlertTitle>Coming Soon</AlertTitle>
        <AlertDescription>This feature is coming soon.</AlertDescription>
      </Alert>
    </div>
  );
};

export default AdminCRMPage;
