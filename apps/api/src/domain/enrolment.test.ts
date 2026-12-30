import { describe, expect, it } from 'vitest';
import { evaluateEnrolmentEligibility } from './enrolment.js';

const base = {
  cohortStatus: 'ENROLLING' as const,
  enrolmentEndsAt: new Date('2027-01-10T12:00:00.000Z'),
  capacity: 20,
  confirmedCount: 8,
  alreadyEnrolled: false,
  now: new Date('2027-01-05T12:00:00.000Z'),
};

describe('evaluateEnrolmentEligibility', () => {
  it('allows an eligible learner', () => {
    expect(evaluateEnrolmentEligibility(base)).toEqual({ eligible: true, reason: null });
  });

  it('prevents duplicate enrolment', () => {
    expect(evaluateEnrolmentEligibility({ ...base, alreadyEnrolled: true })).toEqual({
      eligible: false,
      reason: 'ALREADY_ENROLLED',
    });
  });

  it('requires an open cohort', () => {
    expect(evaluateEnrolmentEligibility({ ...base, cohortStatus: 'DRAFT' })).toEqual({
      eligible: false,
      reason: 'COHORT_NOT_OPEN',
    });
  });

  it('rejects enrolment after the deadline', () => {
    expect(evaluateEnrolmentEligibility({ ...base, now: new Date('2027-01-11T00:00:00.000Z') })).toEqual({
      eligible: false,
      reason: 'DEADLINE_PASSED',
    });
  });

  it('prevents over-capacity enrolment', () => {
    expect(evaluateEnrolmentEligibility({ ...base, confirmedCount: 20 })).toEqual({
      eligible: false,
      reason: 'COHORT_FULL',
    });
  });
});
