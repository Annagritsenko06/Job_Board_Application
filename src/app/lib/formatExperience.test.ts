import { describe, expect, it } from 'vitest';
import { formatExperience } from './formatExperience';

describe('formatExperience', () => {
  it('formats a bounded experience range in Russian', () => {
    expect(formatExperience(1, 3)).toBe('1–3 года');
  });

  it('formats an open-ended experience range as a minimum', () => {
    expect(formatExperience(6, null)).toBe('От 6 лет');
  });

  it('labels a zero-to-zero range as no experience', () => {
    expect(formatExperience(0, 0)).toBe('Без опыта');
  });

  it('leaves an unspecified experience range blank', () => {
    expect(formatExperience(null, null)).toBe('');
  });
});
