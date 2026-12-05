---
attention: live
---
# Content-graph CMS migration — Tasks
## Background
Migrate `my-website` off live WordPress/WPGraphQL queries onto file-backed `content-graph/0.1` documents under `content/` edited in `tailless`. [Concept](content-graph-cms.md).
## General Principles
- Keep `content/` directly editable and validatable in `tailless` using `media/...` relative paths.
- Keep existing frontend component contracts (`WordPressPost`, `WordPressCaseStudy`, `WordPressPage`, `HomePageContent`, `FooterSettings`, `GutenbergBlock`) stable so visual design and route transitions stay unchanged.
- Do not alter unrelated dirty files or active spikes, and do not deploy live or push commits.
## Current State Overview
Exported all published WordPress content (20 posts, 5 case studies, 4 pages, site/footer settings, and 408 referenced media files) into `content/` validated by `tailless`. Promoted the frontend compiler (`apps/frontend/utils/content-graph.ts`), file-backed store (`apps/frontend/utils/content-store.ts`), and `/media/[...path]` route, switched `useWordPress.ts` and prefetch composables to read `content/` by default (keeping `NUXT_CONTENT_SOURCE=wordpress` opt-in), and updated static route discovery, output finalization, preview, and Bunny deploy scripts.
## To Do
## Ready for human visual QA
- Visual parity check across home, writing index/posts, case studies (including USCIS attachments, Mega Gallery masonry, footnotes, Shiki code blocks, and embeds), `/about`, `/now`, `/side-projects`, and `/dev/uscis-systems` / `/dev/content-graph`.
- Opening `/Users/aslan/work/my-website/content` in the `tailless` desktop editor window to confirm live authoring/media feel against `nuxt dev`.
## Done
- Export all published posts (20), case studies (5), pages (`home`, `about`, `writing`, `side-projects`), footer/site settings, and 408 referenced media files into `content/` (`content/posts/`, `content/case-studies/`, `content/pages/`, `content/site-settings.json`, `content/media/`) via `scripts/export-wp-to-content.mjs`, validated cleanly with `tailless validate`, `tailless format`, `tailless list`, and `tailless-mcp` with zero `raw` fallback nodes.
- Promote `apps/frontend/utils/content-graph.ts`, add `apps/frontend/utils/content-store.ts` and `apps/frontend/server/routes/media/[...path].get.ts` (including HTTP `Range` support and Nuxt dev live disk reload), and wire `useWordPress.ts`, `/dev/content-graph`, `/dev/uscis-chapters`, and `nuxt.config.ts` to read `content/` by default while removing the disposable `assets/content-graph-trial/` folder.
- Update `static-routes.mjs`, `static-finalize-output.mjs`, `static-deploy-plan.mjs`, `static-deploy-bunny.mjs`, `scripts/generate-preview.mjs`, `.env.deploy.example`, and `package.json` for WordPress-free static generation and `/media/` verification and SHA-256 skip logic.
- Verify `corepack pnpm check`, `corepack pnpm build`, `corepack pnpm static:generate:content`, `corepack pnpm inspect:static`, `STATIC_DEPLOY_DRY_RUN=1 corepack pnpm deploy:bunny`, HTTP `static:preview` route/asset checks, and Nuxt dev `/media/` `Range` + live `tailless apply` round-trip propagation.
