import ThemeTab from "components/admin/theme/theme-tab";

const AdminThemePage = ({ params: _params }: { params: Promise<{ tenantId: string }> }) => {
  return <ThemeTab />;
};

export default AdminThemePage;
