import { describe, expect, it } from 'vitest';
import { makeSlug } from '../domain/slug.js';

describe('course slug generation', () => {
  it('normalises titles into URL-safe slugs', () => {
    expect(makeSlug('Full-Stack Foundations: Build & Ship!')).toBe('full-stack-foundations-build-ship');
  });
  it('handles whitespace and punctuation', () => {
    expect(makeSlug('  Data   & AI  ')).toBe('data-ai');
  });
});
