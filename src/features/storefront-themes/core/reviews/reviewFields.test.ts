import { describe, expect, it } from 'vitest';
import { fieldsFromSettings, reviewFieldsProblem } from './reviewFields';

const base = { askComment: true, commentRequired: true, askPhotos: false, askProduct: true, extraQuestions: [{ id: 'a', label: 'How did you find us?', required: false }] };

describe('review form fields', () => {
  it('starts from exactly what the standard form asks', () => {
    const fields = fieldsFromSettings(base);
    expect(fields.map(f => f.id.replace(/^q_.*/, 'q'))).toEqual(['rv_rating', 'rv_name', 'rv_contact', 'rv_about', 'rv_comment', 'q']);
    expect(fields.find(f => f.id === 'rv_comment')?.required).toBe(true);
  });

  it('says what stops a save', () => {
    expect(reviewFieldsProblem(fieldsFromSettings(base))).toBeNull();
    expect(reviewFieldsProblem([{ id: 'q', type: 'dropdown', label: 'City', options: [] }])).toContain('choice');
    expect(reviewFieldsProblem([{ id: 'q', type: 'text', label: ' ' }])).toContain('label');
  });
});
