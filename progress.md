# Progress

Newest entry first. At most five lines per session (ten for a handoff). Move older entries to `docs/progress-archive.md` when this file passes 5,000 tokens.

## Open items

- Story 004b (Italian) is on hold since 2026-09-30 until a native Italian reviewer is available.
- Story 005 (Ask the portfolio) is on hold since 2026-10-01; retrieval work continues in `rag-bm25-search`, and a fifth case study waits for a larger eval measured over several runs.
- Custom domain `jesusroncal.dev` dropped on 2026-09-30; the site stays on `jesusroncal94.github.io`.

## 2026-12-30 CV and cases corrected from the verified evidence

- Done: new CV export and Spanish (canvas 019); home page and four cases corrected, case 04 rewritten without the hourglass (incident in canvas 002).
- Verified with: 32 files, 438 tests; build checks; both CV PDFs at 2 pages; no page overflow at 12 widths on both home pages and the eight case pages; a fresh-context review. Not run locally: Lighthouse and a comparison with the Penpot frames, which still show the old texts.
- Open issues: stories 001, 016 and 018 keep criteria the site no longer meets; Jesus decides how to retire them. At 1280 px "110+ PRs · 30 h" is slightly wider than its box, inside the card.
- Next step: Jesus reviews, pushes, adds the `human-approved` label (an existing test changed) and merges.

## 2026-12-21 pending 10 closed as noise, tracker verified

- Done: decision 10 recorded in the Phase 4 analysis and canvas 009 (PR 62): one page view dropped since the fix, no new warning, no code change. A tagged verification visit by Jesus confirmed the tracker on the published site, unchanged in code since PR 61.
- Verified with: read-only PostHog queries, the tagged `$pageview` at 20:37:26 UTC with no ingestion warning, and `docker compose run --rm test` (31 files, 445 tests). Lighthouse and layout checks not run: no site file changed.
- Open issues: seven automated-looking bursts (56 page views) carry no test tag, origin unknown; two untagged visits at 20:33 and 20:36 UTC, most likely Jesus, count as real traffic.
- Next step: Jesus pushes and merges this entry.

## 2026-12-11 skill badges and Spanish skills on the CV

- Done: the export brings two Google Cloud skill badges and Google ADK; the CV shows them in both languages, and the Spanish CV translates its general skills; the `privacy-boundary` diagram names the badges (canvas 019).
- Verified with: 445 tests, the build checks, both PDFs read at 2 pages. Lighthouse not run locally; it runs in CI.
- Open issues: page 2 of the Spanish PDF has room for one more line only.
- Next step: Jesus pushes and merges PR 61 when CI is green.

## 2026-12-11 resident of Lima, open to remote roles

- Done: the hero, CV, preview image and structured data say Lima; the hero and contact offer remote roles; both languages (canvases 001, 003, 013). Story 001's fourth criterion reworded with Jesus's approval.
- Verified with: 430 tests, the build checks, zero overflow at 12 widths, both CV PDFs at 2 pages. Lighthouse not run locally; it runs in CI.
- Open issues: the Penpot frames still say Milan.
- Next step: Jesus pushes, adds the `human-approved` label (an existing test changed) and merges.

## 2026-11-05 update to standard 1.1.6

- Done: `ads update` from v1.1.0 to v1.1.6; only `.copier-answers.yml` and the checker pin in `.github/workflows/standard.yml` change, with no conflicts. The 1.1.5 template fix to `scripts/check.sh` does not apply to this `check_command`.
- Verified with: `docker compose run --rm test` (28 files, 430 tests) and `ads check` (conforms at L2). The Lighthouse and layout checks were not run: no site file changed.
- Open issues: none.
- Next step: Jesus pushes, adds the `human-approved` label (guarded paths) and merges.

## 2026-10-29 update to standard 1.1.0 with diagrams

- Done: `ads update` to v1.1.0 with `diagrams=true`; `update-diagram` skill from the template (both copies); `postprocess-svg.sh` and a site `tokens.json` (Geist, Piedra roles); site specifics moved into `docs/design/README.md`.
- Verified with: `ads check` (conforms), `tests/docs.test.ts` and the other 27 test files in Docker; `postprocess-svg.sh` reports all seven SVGs unchanged. The full `scripts/check.sh` also scans stale worktrees under `.claude/worktrees/` and fails four tests there, none in this tree.
- Open issues: the TS post-processor (`scripts/postprocess-svg.ts`, `src/lib/svg.ts`) and the shell one share the font list in two places.
- Next step: Jesus pushes, adds the `human-approved` label (guarded paths) and merges.

## 2026-10-28 adopt the AI delivery standard

- Done: profile `site` at L2 from ai-delivery-standard v1.0.0; rules moved from `CLAUDE.md` to `AGENTS.md`; SPDD mapped (ADR 0001); `update-diagram` moved to `.agents/skills/`.
- Verified with: `ads check` and `./tasks.ps1 test` in Docker.
- Open issues: `ci-scope.ts` still treats `CLAUDE.md` and `.claude/skills/` as documentation, not `AGENTS.md`, `.agents/skills/` or `progress.md`.
- Next step: Jesus pushes, adds the `human-approved` label and requires the `standard` checks on `main`.
