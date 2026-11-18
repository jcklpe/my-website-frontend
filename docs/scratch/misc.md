# Misc Inbox
Live inbox for loose observations. Use `project-workflows/triage-project-misc/SKILL.md` for routing workflow.

Use this file only for genuinely new unclustered notes. Once a note has a clear home, move it into the relevant spike doc and delete it from here. Keep only the latest routing session as a short handoff; replace it on the next review.

## Unrouted Items
- **Prototype anchor navigation** (2026-11-17, USCIS comparison QA). After lightbox and viewport checks on `/dev/uscis-systems`, some native fragment links updated the URL without scrolling to the target; manual scrolling worked. Recheck in a fresh session before attributing this to the router, transition state, or browser automation. No shared navigation change made.

- **Mobile navigation composition** (2026-10-19; explicitly deferred). The navigation overlaps the hero in a way the user dislikes. A full-width bar across the screen may be a better composition, but alternatives remain open. Revisit later; this note does not schedule a mobile-nav layout change.

- **Offer shorter versions of long case studies** (2026-09-23; candidate for the content-audit spike). Human readers have consistently said the USCIS case study is too long, while LLM feedback has valued its depth as evidence of serious engagement with the subject. The user currently leans toward preserving the longer version, while acknowledging that not every reader wants that much detail and that several other case studies likely should be shorter. Explore whether a long-form case study could remain canonical while a cheeky, optional popup or invitation offers a shortened version. Do not assume the interaction should be a popup; evaluate tone, accessibility, discoverability, reading flow, SEO/canonical content, editorial effort and whether other case studies need direct shortening instead.

- **Case-study sheen may be unnecessary after live shader work** (2026-09-23). Now that the case studies have a live halftone treatment, snappy transitions and a compelling parallax effect, the intermittent sheen animation may be redundant. This is a later design consideration, not a request to remove it now; revisit it during the interaction-polish spike after the remaining parallax and hover-zone behavior is understood.

- **Footnote orphan sidenote regression watch** (moved from future ideas 2026-07-13). Observed on `http://my-website.localhost/writing/footnote-qa-all-combinations`: footnotes near the bottom of the page, especially markers inside non-paragraph blocks, sometimes failed to show their desktop sidenotes.

  Likely cause/fix applied: orphan sidenotes were originally discovered only once on mount. Writing body blocks are lazy-loaded, and nested/non-paragraph DOM can arrive after that first scan. `OrphanSidenoteRenderer.vue` now watches the footnote map and observes `.content-flow` mutations, rebuilding the orphan list when late markers appear. `FootnoteSidenote.vue` marks orphan-generated sidenotes so the collector does not mistake its own previous render for paragraph-owned coverage.

  If this resurfaces, inspect:

  - whether the missing marker has `sup[data-fn]`
  - whether `footnoteMap.value[uuid]` exists
  - whether an orphan `.footnote-sidenote[data-uuid][class*=is-orphan-sidenote]` was rendered
  - whether the sidenote exists but was classified `is-overflow`

  This is a watch item, not an active spike unless the bug reappears.

  - if you go from home to detail, the navigation is initially hidden. This is good, and intended behavior. But as soon as you scroll down it briefly pops in before rehiding. The rehiding on scroll is intended behavior but not the pop in to then rehide.

## Latest Routing Session
Reviewed 2026-09-23.

- Added the user's optional shorter-version idea for long case studies as content-audit intake, and the possible removal of case-study sheen as deferred interaction-design intake. The footnote watch remains. No item was promoted or decided in this session.

- 2026-10-02, TOC verification: direct entry to trailing-slash writing/case-study URLs in the existing static comparison build can leave `.site-shell.is-route-incoming` hidden and the article apparatus translated offscreen. Canonical URLs without the trailing slash and client-side navigation work. Reproduced on the pre-change baseline; this is separate from removing TOC auto-collapse. Investigate route-entry normalization if revisiting transition reliability. Evidence: ignored `temp-ref-assets/toc-manual-collapse/2026-10-02/{direct-entry-debug,trailing-slash-debug}.json`.

- 2026-11-17, import-cleanup QA: after a batch of normal `wp_update_post` calls, some rendered routes still served their earlier GraphQL content despite the save hook. Explicitly deleting the `my_website_gql_` response transients resolved it. Concurrent cache-index updates may lose registered keys (hypothesis, not established root cause). Investigate bounded invalidation under parallel requests if stale authoring previews recur; no cache implementation change was made in the content cleanup. Private evidence: `references/content-audit/import-cleanup-2026-11-17/` through the local reference configuration.
