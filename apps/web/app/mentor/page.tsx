import { RoleDashboard } from '../../components/role-dashboard';

export default function MentorDashboardPage() {
  return <RoleDashboard allowedRoles={['MENTOR']} heading="Mentor workspace" description="Support assigned cohorts, review learner projects and answer discussions." />;
}
