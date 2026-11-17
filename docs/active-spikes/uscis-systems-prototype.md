---
attention: live
---
# USCIS systems prototype
Explore a bespoke, interactive landing-page section for the USCIS case study without changing its published CMS body or detail route. The existing case study supplies the evidence: InfoPass, Adjudications, and Biometrics evolved independently; alignment emerged through research and shared abstractions rather than an immediate replacement of all three products.

Continues from: docs/active-spikes/content-audit.md

## Approach
Use the site's cream, ink, electric-blue signal, expressive typography, and crisp diagrams. Let the visitor move from separate systems through common work to shared patterns. A schematic must identify itself as an explanation rather than an original product screen. Continue into a readable illustrated account on the same page: research, feature inventory, interface comparisons, and governance. Use plain descriptive headings and prose, without slogans or punchline contrasts. Separate the original logo comparison into responsive pairs using crops of the existing CMS image. Avoid fabricated product specifics, outcome metrics, or a claim that all products became one application.

## Boundary
The experiment lives under `/dev/uscis-systems`, with noindex metadata and exclusion from production static discovery through the existing dev-route treatment. Keep the current case study and CMS untouched. Use prototype-local Vue markup/styles, existing image lightboxes, native controls, keyboard operation, and reduced-motion support. No new page-builder abstraction or CMS schema is needed for this trial. Human review determines whether the visual direction is useful before any integration.

## Implementation
The route owns the interactive systems diagram and interface comparisons. `UscisPrototypeArticle.vue` supplies the illustrated continuation around the interface section through a slot. Prototype prose is a shortened, source-grounded draft in Vue; it is not synchronized with the CMS narrative. Images are resolved from the existing case-study blocks by attachment ID. SVG view boxes and explicit clip rectangles isolate six logos from the original comparison image without creating new uploads. This dependency on the existing attachments is intentional for the trial; production authoring and a full narrative migration remain undecided.
