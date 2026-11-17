# Import cleanup audit — 2026-11-17
Local public CMS only; no production deployment. This is a bounded pass within the [content audit](content-audit.md), preserving prose and authored compositions.

## Coverage
Inventoried 29 published CMS entries: 20 writing posts, five case studies, and four Pages. Also checked the virtual Now route, which mirrors About's Now field. The CMS Writing Page contains placeholder text, but the frontend archive does not render that body; it was left alone. CMS modification dates are recorded in the private inventory and do not imply a human editorial review.

Checked structured blocks, opening-title and featured-image repetition, empty paragraphs, captions, headings, footnote targets, local media, internal destinations, and outbound links. The full inventory and per-route findings live in the ignored evidence store, `references/content-audit/import-cleanup-2026-11-17/`, resolved through `.reference-paths.local.json`. No private drafts or source corpus were copied into tracked docs.

## Applied repairs
Fourteen entries received small content changes. Titles, slugs, publication state, canonicals, featured-media assignments, and authored metadata were preserved. Captions, code blocks, and footnote blocks are byte-for-byte unchanged.

| Repair | Entries |
| --- | --- |
| Remove four captionless opening images identical to the existing hero | Neural Network Part 1; Neural Network Part 2; Skonk Works; The Deciding Part |
| Remove five exact article-title repetitions at the start of the body | Oculus Medium; How Artists Can Use Neural Networks to Make Art; Quill VR; Neural Network Part 2; Skonk Works |
| Remove five empty paragraph blocks | Job Corps; Neural Network Part 4; Maps of the World in Its Becoming; A UX designer designs a programming language; Design Principles for Enzo |
| Repair eleven obsolete reading links to exact current CMS counterparts | Travis County → Job Corps; Part 1 → neural-network introduction and Oculus Medium; Part 2 → Part 1 twice; Skonk Works → Part 1 and Travis County; Part 3 → Skonk Works, Part 2, and neural-network introduction; Part 4 → neural-network introduction |
| Restore italic markup instead of visible Markdown underscores | Part 3's original-publication credit; wording and historical source URL retained |

The repaired CMS links pass through the existing frontend URL normalizer and resolve to the correct `/writing/` and `/case-studies/` routes. No broad conversion of Medium links was made: some deliberately refer to external publications, and canonical ownership was not changed.

## Needs judgment
These findings remain unchanged.

| Surface | Finding | Decision needed |
| --- | --- | --- |
| [The Deciding Part](http://my-website.localhost/writing/the-deciding-part-what-cant-be-automated-0533f36309fd) | After the hero, the opening has “Nobody can automate the wanting.”, a “The Deciding Part” heading, then “Nobody automates the wanting.” | Decide whether this is intentional repetition or an imported subtitle/body duplication. The sentences are not identical, so neither was removed. |
| [Oculus Medium](http://my-website.localhost/writing/what-ive-learned-sculpting-in-virtual-reality-oculus-medium-15ba6b16d93a) and [Google Blocks](http://my-website.localhost/writing/quick-review-of-google-blocks-c04cbbb53fa4) | The hero is repeated after introductory paragraphs, rather than as a literal opening block. | Decide whether the body image provides a useful full view or simply repeats the opener. Left intact to avoid changing the reading composition by inference. |
| Other hero reuse | Neural-network introduction, Quill VR, Parts 3/4, AI Art Ethos, Latent Space, code as pure art, Idolatry Machine, the first Enzo article, and Building Enzo reuse the hero within the narrative. Several have captions, credits, or explicit nearby references to the picture. | Retain unless a separate hero choice or caption treatment is selected. These were not treated as automatic duplicates. |
| [Side Projects](http://my-website.localhost/side-projects) | The Vox Veniae event-registration URL returned 404. Vurv did not resolve during the check. | Choose an enduring event/project reference or retain historical text without the dead destination. No equivalent replacement was established. |
| Old downloads, subscriptions, and source credits | Jackalope homepage/feed/cloud links no longer resolve; Idolatry Machine's `cloud.aslanfrench.work/s/free-images` archive also did not resolve. Historical “Originally published at” credits still point to Jackalope. Part 3's link labeled “facebook page” points to its newsletter signup, so its intended social destination also needs confirmation. | Establish which resources still exist and where. Reading links with exact current counterparts were repaired; historical attribution and subscription promises need a separate editorial decision. |
| Tutorial resources | Part 3's `deep-style-batch.sh` link redirects to a renamed GitHub repository but returns 404. Part 4's RGB/HSL demonstration returns 404. The GPU comparison and Vurv links in Part 1 did not resolve. | Identify the intended surviving files/resources, or decide how to present unavailable historical resources. No substitutes were guessed. |
| Heading hierarchy | Part 1 begins its sections at h4. Part 3 mixes h4 and h3 without a preceding h2. | Choose the intended hierarchy in a later pass. Changing these levels also changes visible typography, so this pass did not resize them. |
| Image alternatives and embeds | The source scan found 256 body-image occurrences with empty/missing alternatives and 11 with generic imported “Aslan French's image-…” alternatives. These counts include decorative/repeated images and are not a count of accessibility violations. Provider-generic embed titles remain a known content-audit item. | Classify image purpose and supply meaningful alternatives where needed. Do not replace them with guessed descriptions or filenames. |

No exact repeated top-level paragraph/heading blocks longer than 25 characters were found within the current individual bodies. This does not rule out near-duplicates such as The Deciding Part's opening. The earlier Side Projects duplication note is not reproduced by this exact-match scan; no section was removed.

## Verification and limits
- All 29 CMS-backed routes and `/now` returned HTTP 200. Each rendered page has one h1; the scan found no duplicate element IDs or unresolved same-page fragment links.
- All 560 attachment originals exist on disk. The rendered-page scan checked 394 distinct local media/size variants and found none missing. This verifies file availability, not the visual meaning or completeness of every screenshot.
- All eleven repaired reading links normalize to existing frontend routes. Exact saved content was compared with the intended edits for all 29 entries, including unchanged entries. Authored metadata was compared against the backup.
- Checked 214 distinct outbound links: 166 returned 200 and one returned 203; four returned 404, 18 returned 403, one returned 401, two returned 429, and 22 encountered DNS or timeout errors. The obsolete Job Corps URL is one of the four 404s and was repaired. Access-denied, rate-limited, and timed-out responses are inconclusive, not proof of dead links. Successful HTTP responses do not establish content equivalence or detect every soft 404.
- Browser review confirmed the cleaned Part 2 opening at desktop and phone sizes and the other three repaired hero openings at phone size, without horizontal overflow. The remaining copy/layout judgments above were not resolved by automated checks.
- No application code or shared styles changed; lint/typecheck were not rerun for this CMS/documentation-only pass.

## Recovery
Full CMS database/uploads backup: ignored `.backups/cms/content/2026-11-17T060513Z/`, created without pruning. The private evidence store contains exact before/after content, the patch plan, scripts, inventory, HTTP results, and rendered checks. WordPress generated `_pingme`/`_encloseme` housekeeping markers during the updates; new pending markers were removed and the authored metadata comparison then passed. Stale GraphQL responses required explicit cache invalidation before fresh frontend verification; the cache observation is recorded in scratch intake.

The Git checkpoint records this audit and its disposition. CMS content remains in WordPress and the private backups, not in Git. Publishing is a separate action.
