import { expect, it } from 'vitest';
import { parseSkillBadges } from '../src/lib/profile/parse';

const badge = (issuer: string, name = 'Build Example Agents') =>
  `- [${name}](https://www.credly.com/badges/00000000-0000-4000-8000-000000000001), skill badge — ${issuer}, Nov 2026`;

it('refuses a remark in the badge line and a badge called a certification', () => {
  expect(parseSkillBadges(badge('Google Cloud'))).toHaveLength(1);
  for (const line of [
    badge('Google Cloud, a private remark'),
    badge('Google Cloud (a private remark)'),
    badge('Google Cloud certified'),
    badge('Google Cloud Certified'),
    badge('Google Cloud', 'Google Cloud Certified Example'),
  ]) {
    expect(() => parseSkillBadges(line)).toThrow(/Unrecognised skill badge/);
  }
});
