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
Separate preview implemented at `http://my-website.localhost/dev/uscis-systems`. Current CMS content and case-study route are unchanged. No production change selected.
## To Do
## Ready for human visual QA
- U1. Review the three-stage diagram, shared-pattern highlighting, typography, motion, and original-screen comparisons. Decide whether this direction warrants further development or integration.
## Done
- U2. Checked desktop, 800px tablet, and 390px phone layouts; native stage and pattern controls; keyboard stage activation; original-image loading, evidence switching, lightbox opening and Escape dismissal. Reduced-motion emulation removes transitions. No horizontal overflow at the tested widths or browser console errors. `corepack pnpm check` passes with the two existing About/Now `v-html` warnings. Real-device motion feel remains human QA.
