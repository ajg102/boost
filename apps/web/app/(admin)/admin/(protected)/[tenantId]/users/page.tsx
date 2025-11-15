import { listUsers } from "app/actions/admin/users/listUsers";
import { UsersPage } from "components/admin/users/users-page";

interface UsersPageProps {
  params: Promise<{ tenantId: string }>;
}

const UsersPageServer = async ({ params }: UsersPageProps) => {
  const { tenantId } = await params;

  const usersResult = await listUsers({ tenantId });
  const users = usersResult.ok ? usersResult.data : [];

  if (!usersResult.ok) {
    console.error(usersResult.error);
  }

  return <UsersPage tenantId={tenantId} initialUsers={users} />;
};

export default UsersPageServer;
