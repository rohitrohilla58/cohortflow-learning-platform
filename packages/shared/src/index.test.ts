import { describe, expect, it } from 'vitest';
import { APP_NAME, APP_TAGLINE, USER_ROLES } from './index.js';

describe('shared product constants', () => {
  it('exposes the CohortFlow identity', () => {
    expect(APP_NAME).toBe('CohortFlow');
    expect(APP_TAGLINE).toContain('Learn together');
  });

  it('contains all five server roles', () => {
    expect(USER_ROLES).toHaveLength(5);
    expect(USER_ROLES).toContain('SUPER_ADMIN');
  });
});
