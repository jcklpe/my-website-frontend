---
attention: live
---
# Content-graph CMS migration
Replace the local WordPress + WPGraphQL runtime dependency in `my-website` with file-backed `content-graph/0.1` JSON documents and local media assets authored in `tailless`.

Continues from: `/Users/aslan/work/tailless/docs/active-spikes/full-editor.md`

## Approach
Export all published WordPress content (posts, case studies, standalone pages, Home/About/Footer structured metadata, SEO descriptions, canonical URLs, and referenced uploaded media) from the running CMS into `content/` at the repository root (`content/posts/`, `content/case-studies/`, `content/pages/`, `content/site-settings.json`, `content/media/`). Keep `media/...` relative paths inside content-graph assets so `tailless` opens `content/` directly with working local media and validates every file against `content-graph/0.1`.

Promote the frontend compiler into `apps/frontend/utils/content-graph.ts` and add a Vite/Nuxt store (`apps/frontend/utils/content-store.ts`) plus a `/media/[...path]` dev/SSR route so Nuxt HMR, SSR, and static generation consume `content/` natively without running WordPress or Docker. Keep WordPress GraphQL selectable via an explicit opt-in (`NUXT_CONTENT_SOURCE=wordpress`) without breaking existing `docker/` or `apps/cms/` tooling.

Update static route discovery, static output finalization, static preview, and the Bunny deploy planner/deployer so `/media/...` local media is copied into `.output/public/media/`, validated against `content/media`, and uploaded cleanly on publish (keeping `STATIC_DEPLOY_DRY_RUN=1` intact).

## Boundary
- Preserve existing WordPress data, Docker Compose services, and unrelated active spikes in `TODO.md` and `docs/active-spikes/` (`content-audit.md` stays untouched).
- Preserve all visual parity details expected by existing frontend block renderers and prototype pages (including `data-attachment-id` / `wp-image-*` IDs for `/dev/uscis-systems`, `data-columns` on `MegaGalleryBlock`, `ImageBlock` widths/alignments, `VideoBlock` dimensions, `CodeBlock` language + inline code, and `usePostFootnotes` IDs/back-links).
- Do not push commits or deploy to live Bunny CDN during this spike.
