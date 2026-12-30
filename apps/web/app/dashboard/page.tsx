import { RoleDashboard } from '../../components/role-dashboard';

export default function StudentDashboardPage() {
  return <RoleDashboard allowedRoles={['STUDENT']} heading="Your learning overview" description="See your courses, next steps and progress in one place." />;
}
