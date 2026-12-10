import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import data from '../data/public-profile.json';
import { mergeCv, parseCv, parseProfile } from '../src/lib/profile/parse';
import type { PublicProfile } from '../src/lib/profile/schema';

const read = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const URL_A = 'https://www.credly.com/badges/00000000-0000-4000-8000-000000000001';
const BADGE = `- [Build Example Agents (EX)](${URL_A}), skill badge — Example Cloud, Nov 2026`;
const cvWith = (bullet: string) =>
  `${read('cv-base.md').replace('## Education\n', '## Education & Certifications\n').trimEnd()}\n\n${bullet}\n<!-- private note -->\n\n## Skills\n- Not a badge\n`;

describe('skill badges', () => {
  it('reads name, link, issuer and month, and joins them to the profile', () => {
    const badges = [{ name: 'Build Example Agents (EX)', url: URL_A, issuer: 'Example Cloud', date: '2026-11' }];
    const cv = parseCv(cvWith(BADGE));
    expect(cv.skillBadges).toEqual(badges);
    expect(mergeCv(parseProfile(read('profile.md')), cv).skillBadges).toEqual(badges);
  });

  it('refuses any other line in the section', () => {
    for (const bullet of [
      '- A private remark',
      BADGE.replace('skill badge', 'professional certification'),
      BADGE.replace('Nov', 'Nvo'),
      BADGE.replace('Example Cloud', 'Example Cloud +00 123 456 789'),
    ]) {
      expect(() => parseCv(cvWith(bullet))).toThrow(/Unrecognised skill badge|Private detail/);
    }
  });

  it('refuses a link outside Credly', () => {
    const cv = parseCv(cvWith(BADGE.replace('www.credly.com', 'example.com')));
    expect(() => mergeCv(parseProfile(read('profile.md')), cv)).toThrow();
  });

  it('keeps the exported badges, so a renamed section does not drop them unnoticed', () => {
    expect((data as PublicProfile).skillBadges).toHaveLength(2);
  });
});
