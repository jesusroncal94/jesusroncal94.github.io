# 013 — Search engines know who this is

Story: [013](../stories/013-search-engines-know-who-this-is.md). Analysis:
[Phase 1.6](../analysis/phase-1-6-structured-data.md). No frames: nothing visible changes.

**Status:** implemented on 2026-10-07; the story, decisions 1–5 (with the name "Jesús Roncal"
only) and the canvas start were approved that day. Published with #19; the article
author fix, approved the same day, with #20. Done on 2026-10-07, story 013 closed after the Rich
Results Test on the published site.

## R — Requirements

The home pages declare a profile page about one person; the case pages declare articles by that
person; no other page declares anything. Every value comes from a source the page already shows.

**Done when:**
- The home pages carry `ProfilePage` → `Person` and the case pages `Article` with `author`
  pointing to the same `@id`, in both languages; the CV, privacy and 404 pages carry none.
- Case pages declare `og:type` `article`; every other page keeps `website`.
- Unit tests for the builders pass; the post-build check passes and fails on a missing or broken
  block.
- Lighthouse passes in CI.
- Jesus's Rich Results Test on the published home page and one case reports the items and no
  errors.

## E — Entities

```ts
// src/lib/structured-data.ts
PERSON_ID                                   // `${site}/#person`
personEntity(input: PersonInput): Person    // name, jobTitle, address, url, image, sameAs
profilePage(input: ProfilePageInput): ProfilePage
caseArticle(input: CaseArticleInput): Article
toJsonLd(data: object): string              // JSON with `<` escaped as <

// Base.astro
structuredData?: object
ogType?: 'website' | 'article'              // default 'website'
```

## A — Approach

Decisions 1–5 of the analysis.

1. **Pure builders, page inputs.** The builders take plain values; the pages pass what they
   already compute (title, description, preview path, locale, profile fields, portrait URL), so
   the data cannot drift from what is shown.
2. **One script tag, rendered by `Base`.** The page hands `Base` an object; `Base` serialises it
   safely.
3. **Checked after every build,** like links and previews.

## S — Structure

```
src/lib/structured-data.ts           builders and toJsonLd
tests/structured-data.test.ts        happy path for each builder, and the escaping
src/layouts/Base.astro               + structuredData, ogType
src/pages/[...locale]/index.astro    ProfilePage with Person
src/pages/[...locale]/work/[slug].astro   Article; ogType 'article'
src/lib/structured-data-check.ts     findStructuredDataProblems(files)
scripts/check-structured-data.ts     runs it on dist/ after the build
tests/structured-data-check.test.ts
package.json                         build script gains the check
```

## O — Operations

1. **Builders.** `structured-data.ts` with the entities above. `personEntity` takes `name`,
   `jobTitle`, `city` and `country`, `url`, `image`, `profiles`; `caseArticle` takes `headline`,
   `description`, `image`, `url`, `inLanguage`. `toJsonLd` escapes `<`. Tests: a person, a
   profile page, an article, and a summary containing `</script>` that stays inside the string.
2. **`Base`.** Renders `<script type="application/ld+json" set:html={toJsonLd(structuredData)} />`
   when given, at the end of `<head>`; `og:type` from `ogType`. Check: with neither prop, every
   page's HTML is byte-identical to before.
3. **Pages.**
   - Home: the person from `site.displayName`, `og.role`, the export's `city` (split into
     locality "Milan" and country "IT" through a small checked map, so an unknown city fails the
     build), `localePath(locale)` made absolute, the hero's 840 px WebP portrait made absolute,
     and the export's LinkedIn and GitHub. Wrapped in `profilePage` with the page title and
     language.
   - Case: `caseArticle` from the case title, summary, absolute preview path, page address and
     language; `ogType="article"`.
   - The preview image address in the article is the same one `og:image` uses; if the
     post-build versioning adds `?v=` to `og:image`, the article's address must match it, and
     the check compares them.
4. **The check.** `findStructuredDataProblems` reads every built page: home and case pages need
   exactly one block that parses, with the expected `@type`, the shared `@id`, and non-empty
   required fields; an article's image must equal the page's `og:image`; every other page must
   have none. The build script runs it after the preview check. Test: one good set and one of
   each failure.
5. **Check.** Tests and build; the generated blocks read for every home and case page in both
   languages; Lighthouse in the pull request's CI; after the deploy, Jesus runs the Rich Results
   Test and the result is recorded.

## N — Norms

All of [norms.md](norms.md). In particular:
- "Truthfulness": no value that the page does not already show; no invented dates; the full name
  stays out.
- "Tests cover the happy path", plus the failures the check exists to catch.

## S — Safeguards

- Nothing visible changes, and pages without the new props render byte for byte as before.
- No email, employer or date is published.
- The JSON-LD block is data: it adds no executed script and no request.

## Sync — 2026-10-07 (operations 1–4)

This section is authoritative where it differs from the operations above.

- **Op 1** (`e8fdf97`). As written. `PERSON_ID` became `personId(site)`, so the builders take
  the site instead of reading a constant.
- **Op 2** (`cddf4e1`). As written, with `is:inline` on the script so Astro leaves the data
  block alone. With neither prop, all 15 pages were byte-identical to the build before it.
- **Op 3** (`cfc59dd`).
  - The city goes through `placeOf` in `structured-data.ts`: "Milan, Italy" gives `Milan` and
    `IT`; a country without a code throws and fails the build. Two tests cover it.
  - **The portrait is 660 px, not 840.** The source image is 660 px wide and Astro does not
    enlarge it, so the "840" variant is 660 px. The person's `image` is the widest WebP that
    the hero actually serves. The hero's `getImage` calls moved into `src/lib/portrait.ts`, so
    the hero and the data share one call and no extra file is built (`_astro/` unchanged).
  - The `?v=` is added after the build, so `versionPreviewUrls` now versions the block's
    `"image"` the same way it versions `og:image`. One test covers it.
  - Against the build before op 3: CV, privacy and 404 pages are byte-identical; the homes
    differ only by the block, the cases only by the block and `og:type`.
- **Op 4** (`02469d7`). As written. The expected `@id` is derived from the page's `og:url`,
  and the check also requires the block's `url` to be that address. Home and case pages are
  recognised by path, with the locale prefixes taken from `LOCALES`. The first version used
  any two letters and took `cv/` for a locale; the build caught it, and a test now covers it.
  `npm run build` runs the check after the preview check.

**Verified on 2026-10-07, on the production build:**
- Tests: 290 pass (`structured-data`, `structured-data-check`, `preview`).
- Build checks: 15 pages, links "none broken", previews "all complete", structured data "all
  valid".
- The check against the real `dist/`, with the home's block removed and one case's `?v=`
  stripped by hand: both reported, exit code 1. Rebuilt afterwards.
- The generated blocks, read one by one:
  - `/` and `/es/` each carry a `ProfilePage` in their own language and address, with the
    `Person` `https://jesusroncal94.github.io/#person`: "Jesús Roncal", "AI & Backend
    Engineer", Milan/IT, the portrait, LinkedIn and GitHub.
  - The four cases in each language carry an `Article` with the page's title, summary,
    address and language, `author` that same `@id`, and `image` equal to the page's versioned
    `og:image`.
  - CV, privacy and 404 pages carry none, and keep `og:type` `website`; the eight cases
    declare `article`.
- No email, employer or date appears in any block.
- **Lighthouse,** pull request #19, run `37640344837` (3 min 22 s), 15 URLs × 3: every
  assertion passes; all seven shards' assertion files are empty. Every page scores median
  performance 1, accessibility 1 and best practices 1, with median LCP 1356–1361 ms and CLS at
  most 0.005. SEO is 1 on the homes, cases and privacy pages; the CV and 404 pages score
  0.63–0.66 because they are `noindex` on purpose, as before.

**Verified on the published site, 2026-10-07,** after #19 was merged (`22ed453`) and deployed
(run `37641801597`, 3 min 26 s):
- `curl`: `/`, `/es/`, `/work/02-cost-leak/` and `/es/work/04-freya/` carry one block each; the
  cases declare `og:type` `article`; `/cv/`, `/privacy/` and a missing address carry none. The
  article's image is its `og:image`, `?v=` included, and both it and the portrait answer 200.
- Jesus's Rich Results Test (smartphone crawler):
  - `/`: **Profile page**, 1 valid item ("Jesús Roncal"), no warnings.
  - `/work/02-cost-leak/`: **Articles**, 1 valid item, **2 non-critical issues**, both on
    `author`: missing `url` (optional) and missing `name` (optional). Google does not follow
    the `@id` to the home page, so it read the author as a bare `Thing`.

## Sync — 2026-10-07 (the article author)

Approved by Jesus on 2026-10-07 after the Rich Results Test above.

- `caseArticle` takes `author: { name, url }` and writes
  `{ "@type": "Person", "@id": …#person, name, url }`. The name is `site.displayName`, already
  in every case title; the address is the home page of the page's language. The `@id` still
  ties the author to the person on the home page.
- The check requires the author to be a `Person` with that `@id`, a `name` and a `url`; a bare
  reference now fails the build. One test covers it.
- Tests: 290 pass. Build: structured data "all valid" in 15 pages. `/work/02-cost-leak/`
  declares author "Jesús Roncal" at `/`; `/es/work/04-freya/` at `/es/`.

**Verified on the published site, 2026-10-07,** after #20 was merged (`0d40883`) and deployed
(run `37660325573`, 6 min 37 s; Pages' own deploy step took 2 min 42 s):
- `curl`: `/work/02-cost-leak/` declares author "Jesús Roncal" at `/`, `/es/work/04-freya/` at
  `/es/`, both as `Person` with the shared `@id`.
- Jesus's Rich Results Test (smartphone crawler) on `/work/02-cost-leak/`: **Articles**, 1 valid
  item, **no issues**.

**Done when, item by item:** the homes carry `ProfilePage` → `Person` and the cases `Article`
with `author` on the same `@id`, in both languages, and the CV, privacy and 404 pages carry
none; cases declare `og:type` `article` and every other page `website`; builder and check tests
pass and the check fails on a missing or broken block; Lighthouse passes in CI (#19, #20); the
Rich Results Test reports the profile page and the article with no errors, and after #20 with
no warnings. **Story 013 is closed.**

## Sync — 2026-12-11 (Lima, Peru)

The export's city is now "Lima, Peru", so `COUNTRIES` in `structured-data.ts` gains `Peru: 'PE'`
and the home pages' address is `Lima` / `PE`, read in the built `/` and `/es/`. "Lima, Peru" was the
test's example of a city without a country code; with Jesus's approval it is now "Bogotá, Colombia",
and a new assertion covers Lima. The other checks are in [canvas 001](001-twenty-second-scan.md),
"Sync — 2026-12-11".
