export type EnrolmentGateInput = {
  cohortStatus: 'DRAFT' | 'ENROLLING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  enrolmentEndsAt: Date;
  capacity: number;
  confirmedCount: number;
  alreadyEnrolled: boolean;
  now?: Date;
};

export type EnrolmentDecision =
  | { eligible: true; reason: null }
  | { eligible: false; reason: 'COHORT_NOT_OPEN' | 'DEADLINE_PASSED' | 'COHORT_FULL' | 'ALREADY_ENROLLED' };

export function evaluateEnrolmentEligibility(input: EnrolmentGateInput): EnrolmentDecision {
  if (input.alreadyEnrolled) return { eligible: false, reason: 'ALREADY_ENROLLED' };
  if (input.cohortStatus !== 'ENROLLING') return { eligible: false, reason: 'COHORT_NOT_OPEN' };
  if ((input.now ?? new Date()).getTime() > input.enrolmentEndsAt.getTime()) {
    return { eligible: false, reason: 'DEADLINE_PASSED' };
  }
  if (input.confirmedCount >= input.capacity) return { eligible: false, reason: 'COHORT_FULL' };
  return { eligible: true, reason: null };
}
