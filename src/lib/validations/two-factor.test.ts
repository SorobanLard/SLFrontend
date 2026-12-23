import { describe, expect, it } from 'vitest';
import { twoFactorCodeSchema } from './two-factor';

const messagesFor = (value: unknown): string[] => {
  const result = twoFactorCodeSchema.safeParse(value);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe('twoFactorCodeSchema', () => {
  it('accepts a six-digit code', () => {
    expect(twoFactorCodeSchema.safeParse({ code: '123456' }).success).toBe(true);
  });

  it('accepts a code made only of zeros', () => {
    expect(twoFactorCodeSchema.safeParse({ code: '000000' }).success).toBe(true);
  });

  it('rejects codes that are not exactly six characters', () => {
    for (const code of ['12345', '1234567', '']) {
      expect(twoFactorCodeSchema.safeParse({ code }).success).toBe(false);
      expect(messagesFor({ code })).toContain('Code must be 6 digits.');
    }
  });

  it('rejects six characters that are not all digits', () => {
    for (const code of ['12345a', 'abcdef', '12 456', '-12345', '12345.']) {
      expect(twoFactorCodeSchema.safeParse({ code }).success).toBe(false);
      expect(messagesFor({ code })).toContain('Code must contain only numbers.');
    }
  });

  it('does not trim, so surrounding whitespace makes the code invalid', () => {
    expect(twoFactorCodeSchema.safeParse({ code: ' 12345' }).success).toBe(false);
    expect(twoFactorCodeSchema.safeParse({ code: '123456 ' }).success).toBe(false);
  });

  it('rejects a number, a null and a missing code', () => {
    for (const value of [{ code: 123456 }, { code: null }, {}]) {
      expect(twoFactorCodeSchema.safeParse(value).success).toBe(false);
    }
  });
});
