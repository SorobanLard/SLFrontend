import { describe, expect, it } from 'vitest';
import { contactFormSchema } from './contact';

const valid = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  subject: 'Technical' as const,
  message: 'The lesson video does not load on my account.',
};

const messagesFor = (value: unknown): string[] => {
  const result = contactFormSchema.safeParse(value);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe('contactFormSchema', () => {
  it('accepts a complete, valid form', () => {
    expect(contactFormSchema.safeParse(valid).success).toBe(true);
  });

  it('accepts the shortest allowed name and message', () => {
    expect(
      contactFormSchema.safeParse({ ...valid, name: 'Al', message: '1234567890' })
        .success,
    ).toBe(true);
  });

  it('rejects a name shorter than two characters or longer than a hundred', () => {
    expect(messagesFor({ ...valid, name: 'A' })).toContain(
      'Name must be at least 2 characters.',
    );
    expect(messagesFor({ ...valid, name: 'A'.repeat(101) })).toContain(
      'Name must be less than 100 characters.',
    );
  });

  it('rejects an email that is not a valid address', () => {
    for (const email of ['not-an-email', 'a@b', 'a b@example.com']) {
      expect(contactFormSchema.safeParse({ ...valid, email }).success).toBe(false);
      expect(messagesFor({ ...valid, email })).toContain(
        'Enter a valid email address.',
      );
    }
  });

  it('accepts each of the five listed subjects', () => {
    for (const subject of ['General', 'Billing', 'Technical', 'Instructor', 'Report']) {
      expect(contactFormSchema.safeParse({ ...valid, subject }).success).toBe(true);
    }
  });

  it('rejects a subject that is not one of the five', () => {
    const result = contactFormSchema.safeParse({ ...valid, subject: 'Other' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(['subject']);
    }
  });

  it('rejects a message shorter than ten or longer than five thousand characters', () => {
    expect(messagesFor({ ...valid, message: 'too short' })).toContain(
      'Message must be at least 10 characters.',
    );
    expect(messagesFor({ ...valid, message: 'a'.repeat(5001) })).toContain(
      'Message must be less than 5000 characters.',
    );
  });

  it('rejects a form with a field missing entirely', () => {
    for (const key of ['name', 'email', 'subject', 'message'] as const) {
      const without = { ...valid } as Record<string, unknown>;
      delete without[key];
      expect(contactFormSchema.safeParse(without).success).toBe(false);
    }
  });
});
