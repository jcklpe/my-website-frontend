---
attention: live
---
# USCIS systems prototype — Tasks
## Background
A separate art-directed trial of the three-system relationship described in the USCIS case study. [Concept](uscis-systems-prototype.md).
## General Principles
- Preserve the current case study and CMS.
- Distinguish explanatory schematics from original artifacts.
- Keep the core explanation readable without motion or pointer interaction.
## Current State Overview
Separate preview implemented at `http://my-website.localhost/dev/uscis-systems`, with the selected original headline, an unlabelled logo transition, the complete nouns-and-verbs example, and excerpt-led interface comparisons. Current CMS content and case-study route are unchanged. No production change selected.
## To Do
## Ready for human visual QA
- U1. Review the three-stage diagram, shared-pattern highlighting, typography, motion, and original-screen comparisons. Decide whether this direction warrants further development or integration.
- U3. Simplify prototype copy, separate the logo pairs, and extend the page into an illustrated narrative using the existing case-study evidence. Preserve the published case study for comparison. Implemented; review the tone and the transition from overview to research, inventory, interfaces, and governance. This is a condensed layout trial, not a complete port of every original paragraph and artifact.
- U5. Restore “Three systems. Common ground.”, recompose the logos without visible labels, restore the full inventory example, and add wireframe magnification insets. Implemented; review the composition and the selected details on both InfoPass and Adjudications.
- U7. Recompose the interface evidence around large, directly framed excerpts, following the reference presentation approach. Both details are visible without selection; a compact full-screen reference preserves context and lightbox access. Review crop emphasis and readability.
## Done
- U2. Checked desktop, 800px tablet, and 390px phone layouts; native stage and pattern controls; keyboard stage activation; original-image loading, evidence switching, lightbox opening and Escape dismissal. Reduced-motion emulation removes transitions. No horizontal overflow at the tested widths or browser console errors. `corepack pnpm check` passes with the two existing About/Now `v-html` warnings. Real-device motion feel remains human QA.
- U4. Checked the article extension at desktop and phone widths, tablet width fit, section navigation, six logo crops, and the governance lightbox. Explicit SVG clip rectangles prevent adjacent artwork from showing in letterboxed crops. Application checks and touched-file formatting pass; existing About/Now lint warnings remain.
- U6. Verified all 20 inventory list items (5 Investigator fields, 6 Case fields, 9 verbs), desktop and phone inset readability, mouse and keyboard detail selection, and selection reset when switching products. No horizontal phone overflow or browser console errors observed. Application checks pass with the existing About/Now warnings.
- U8. Checked all eight excerpt crops at desktop width, representative InfoPass and Adjudications details at 390px phone width, source-region overlays, product switching, and keyboard lightbox opening/Escape dismissal. No horizontal phone overflow or browser console errors observed. `corepack pnpm check` passes with the existing About/Now lint warnings.
