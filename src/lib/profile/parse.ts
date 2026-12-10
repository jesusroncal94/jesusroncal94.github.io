import { publicProfileSchema, type PublicProfile, type Role, type SkillBadge } from './schema';

const ROLE_HEADING = /^(.+?) — (.+?) \((\d{4}(?:-\d{2})?) to (\d{4}(?:-\d{2})?|present)\)$/;
// The issuer is one to three capitalised words, so a remark typed into the line is refused, not published.
const SKILL_BADGE = /^\[(.+?)\]\((\S+)\), skill badge — ([A-Z][\w.&-]*(?: [A-Z][\w.&-]*){0,2}), ([A-Z][a-z]{2}) (\d{4})$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const BADGES_HEADING = 'Education & Certifications';

export function stripComments(markdown: string): string {
  return markdown.replace(/<!--[\s\S]*?-->/g, '');
}

export function section(markdown: string, path: string[]): string {
  const lines = markdown.split('\n');
  let start = 0;
  let end = lines.length;
  let level = 0;

  for (const title of path) {
    const index = lines.findIndex((line, i) => {
      if (i < start || i >= end) return false;
      const heading = parseHeading(line);
      return heading !== null && heading.level > level && heading.title === title;
    });
    if (index === -1) throw new Error(`Section not found: ${path.join(' / ')}`);

    level = parseHeading(lines[index])!.level;
    start = index + 1;
    const next = lines.findIndex((line, i) => i >= start && i < end && (parseHeading(line)?.level ?? Infinity) <= level);
    end = next === -1 ? end : next;
  }

  return lines.slice(start, end).join('\n');
}

export function parseContact(text: string): { city: string; contact: PublicProfile['contact'] } {
  const fields = bulletFields(text);
  return {
    city: withoutParentheticals(required(fields, 'Location')),
    contact: {
      email: required(fields, 'Email'),
      linkedin: required(fields, 'LinkedIn'),
      github: required(fields, 'GitHub'),
    },
  };
}

export function parseRoles(text: string): Role[] {
  return headingsOfLevel(text, 3).map((heading) => {
    const match = ROLE_HEADING.exec(heading);
    if (!match) throw new Error(`Unrecognised role heading: ${heading}`);

    const [, title, employer, start, end] = match;
    // Commas inside parentheses belong to the organisation: "Intercorp Management (NGR, Innova LATAM)".
    const [organisation, ...location] = splitTopLevel(employer);
    return {
      id: slugify(withoutParentheticals(organisation)),
      title,
      organisation,
      location: location.length ? location.join(', ') : null,
      start,
      end: end === 'present' ? null : end,
    };
  });
}

export function parseEducation(text: string): PublicProfile['education'] {
  return bullets(text).map((line) => {
    const [degree, institution, year] = line.split(' — ');
    return { degree, institution, year: Number(year) };
  });
}

export function parseSkills(text: string): PublicProfile['skills'] {
  return [...bulletFields(text)].map(([group, list]) => ({ group, items: splitTopLevel(list) }));
}

export function parseLanguages(text: string): PublicProfile['languages'] {
  return bullets(text).map((line) => {
    const [name, level] = line.split(' — ');
    return { name, level };
  });
}

export function parseProfile(markdown: string): PublicProfile {
  const source = stripComments(markdown);
  const summary = section(source, ['Profile', 'Summary']);
  const [name, headline] = firstParagraphLine(summary).replace(/\.$/, '').split(' — ');

  return publicProfileSchema.parse({
    name,
    headline,
    ...parseContact(section(source, ['Profile', 'Summary', 'Contact'])),
    roles: parseRoles(section(source, ['Profile', 'Experience'])),
    education: parseEducation(section(source, ['Profile', 'Education'])),
    skills: parseSkills(section(source, ['Profile', 'Skills', 'Technical'])),
    languages: parseLanguages(section(source, ['Profile', 'Skills', 'Languages'])),
  });
}

export interface Cv {
  summary: string;
  roles: { id: string; bullets: string[] }[];
  skillBadges?: SkillBadge[];
}

// Phone numbers in either international or grouped local form, and any email address: none may
// leave cv-base.md, whose contact section is never read.
const PRIVATE_PATTERNS = [/\+\d[\d\s().-]{6,}\d/, /\b\d{3}[\s.-]\d{3}[\s.-]\d{3,4}\b/, /[\w.+-]+@[\w-]+\.[\w.-]+/];

// Only skill badges: any other bullet in the section, or a badge called a certification, is an error.
export function parseSkillBadges(text: string): SkillBadge[] {
  return bullets(text).map((line) => {
    const match = /certif/i.test(line) ? null : SKILL_BADGE.exec(line);
    const month = match ? MONTHS.indexOf(match[4]) + 1 : 0;
    if (!match || !month) throw new Error(`Unrecognised skill badge: ${line.slice(0, 40)}…`);

    const [, name, url, issuer, , year] = match;
    return { name, url, issuer, date: `${year}-${String(month).padStart(2, '0')}` };
  });
}

// Reads only the summary, the role bullets and the skill badges of cv-base.md.
export function parseCv(markdown: string): Cv {
  const source = stripComments(markdown);
  const summary = section(source, ['CV', 'Summary'])
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join(' ');
  const experience = section(source, ['CV', 'Experience']);
  const roles = parseRoles(experience).map(({ id }, index) => ({
    id,
    bullets: bullets(experience.split(/^### .*$/m)[index + 1]).map((line) => line.replace(/\*\*/g, '')),
  }));

  const skillBadges = hasHeading(source, BADGES_HEADING) ? parseSkillBadges(section(source, ['CV', BADGES_HEADING])) : undefined;

  const badgeTexts = (skillBadges ?? []).flatMap(({ name, issuer }) => [name, issuer]);
  for (const text of [summary, ...roles.flatMap(({ bullets }) => bullets), ...badgeTexts]) {
    if (PRIVATE_PATTERNS.some((pattern) => pattern.test(text))) throw new Error(`Private detail in the CV text: ${text.slice(0, 40)}…`);
  }
  if (!summary) throw new Error('The CV has no summary');
  return { summary, roles, skillBadges };
}

// The CV's text joins the profile role by role; a role in one file and not the other is an error.
export function mergeCv(profile: PublicProfile, cv: Cv): PublicProfile {
  const profileIds = profile.roles.map(({ id }) => id).join(', ');
  const cvIds = cv.roles.map(({ id }) => id).join(', ');
  if (profileIds !== cvIds) throw new Error(`The CV's roles (${cvIds}) differ from the profile's (${profileIds})`);

  return publicProfileSchema.parse({
    ...profile,
    summary: cv.summary,
    roles: profile.roles.map((role, index) => ({ ...role, bullets: cv.roles[index].bullets })),
    skillBadges: cv.skillBadges,
  });
}

function parseHeading(line: string): { level: number; title: string } | null {
  const match = /^(#{1,6}) (.+?)\s*$/.exec(line);
  return match ? { level: match[1].length, title: match[2] } : null;
}

function hasHeading(text: string, title: string): boolean {
  return text.split('\n').some((line) => parseHeading(line)?.title === title);
}

function headingsOfLevel(text: string, level: number): string[] {
  return text
    .split('\n')
    .map(parseHeading)
    .filter((heading) => heading?.level === level)
    .map((heading) => heading!.title);
}

function bullets(text: string): string[] {
  return text
    .split('\n')
    .filter((line) => line.startsWith('- '))
    .map((line) => line.slice(2).trim());
}

function bulletFields(text: string): Map<string, string> {
  const fields = new Map<string, string>();
  for (const line of bullets(text)) {
    const separator = line.indexOf(': ');
    if (separator > 0) fields.set(line.slice(0, separator), line.slice(separator + 2).trim());
  }
  return fields;
}

function required(fields: Map<string, string>, key: string): string {
  const value = fields.get(key);
  if (!value) throw new Error(`Missing field: ${key}`);
  return value;
}

function firstParagraphLine(text: string): string {
  const line = text.split('\n').find((candidate) => candidate.trim() && !candidate.startsWith('#'));
  if (!line) throw new Error('Summary has no opening line');
  return line.trim();
}

function withoutParentheticals(value: string): string {
  return value.replace(/\s*\([^)]*\)/g, '').trim();
}

function splitTopLevel(list: string): string[] {
  const items: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of list) {
    if (char === '(') depth++;
    if (char === ')') depth--;
    if ((char === ',' || char === ';') && depth === 0) {
      items.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  items.push(current.trim());
  return items.filter(Boolean);
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
