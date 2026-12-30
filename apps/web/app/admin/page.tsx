import { RoleDashboard } from '../../components/role-dashboard';

export default function AdminDashboardPage() {
  return <RoleDashboard allowedRoles={['ADMINISTRATOR', 'SUPER_ADMIN']} heading="Platform administration" description="Manage users, course approvals, cohorts, support and platform activity." />;
}
