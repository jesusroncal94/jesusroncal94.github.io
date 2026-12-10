import { expect, it } from 'vitest';
import profile from '../data/public-profile.json';
import { localiseProfile, MissingProfileTranslation } from '../src/i18n/profile';
import { es, esKeptInEnglish } from '../src/i18n/profile/es';

const items = profile.skills.flatMap(({ items }) => items);

it('translates every exported skill, or keeps it in English on purpose', () => {
  for (const item of items) expect(() => localiseProfile(item, 'es')).not.toThrow();
  expect(() => localiseProfile('a skill nobody reviewed', 'es')).toThrow(MissingProfileTranslation);
});

it('keeps no skill in English that is translated or no longer exported', () => {
  expect([...esKeptInEnglish].filter((item) => item in es || !items.includes(item))).toEqual([]);
});
