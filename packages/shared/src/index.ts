export const APP_NAME = 'CohortFlow';
export const APP_TAGLINE = 'Learn together. Build together. Grow together.';

export const USER_ROLES = [
  'STUDENT',
  'INSTRUCTOR',
  'MENTOR',
  'ADMINISTRATOR',
  'SUPER_ADMIN',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ENROLMENT_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'CANCELLED',
  'COMPLETED',
  'REJECTED',
] as const;

export type EnrolmentStatus = (typeof ENROLMENT_STATUSES)[number];
