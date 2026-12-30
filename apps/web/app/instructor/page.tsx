import { RoleDashboard } from '../../components/role-dashboard';

export default function InstructorDashboardPage() {
  return <RoleDashboard allowedRoles={['INSTRUCTOR']} heading="Instructor workspace" description="Manage your courses, cohorts, sessions and learner feedback." />;
}
