---
attention: live
---
# Remove WordPress and Retire Local CMS Stack — To Do
## Background
The frontend build, SSR runtime, and static Bunny deployment already read from `content/` (`content-graph/0.1` + `content/media/`) authored with `tailless`. This spike catalogs, safely archives externally to `~/work/my-website-wordpress-backups/`, and removes WordPress, MariaDB, Caddy/Docker CMS plumbing, and WPGraphQL code from `my-website`.

## General Principles
- Verify external backups (database dumps, uploads, raw Docker volumes, `.env`, private plugins, and PHP source) before deleting any file or volume.
- Keep `my-website` building and passing `corepack pnpm check`, `corepack pnpm build`, `corepack pnpm static:generate:content`, and `corepack pnpm inspect:static` at every commit boundary.
- Keep commits scoped by pathspec (`Spike: remove-wordpress-cms`) and leave unrelated dirty files (`docs/active-spikes/content-audit.md`) untouched.

## Current State Overview
- Checkpoint commits landed before removal: `efd9905e` (`my-website`) and `e908dc9` (`tailless`).
- Five local Docker containers (`my-website-cms-1`, `my-website-cms_dev-1`, `my-website-db-1`, `my-website-db_dev-1`, `my-website-proxy-1`) and seven Docker volumes hold live local WordPress/QA/Caddy state alongside `.backups/cms/`.

## To Do
### Phase 2: Teardown Docker & Remove CMS Folders From `my-website`
- [ ] Verify backup integrity (`tar -tzf` checks + file counts) and verify local copies of licensed hero font sources (`Bodoni-Z37.woff2`, `Edwardian-Script-ITC.woff2`) remain in `apps/frontend/public/fonts/` (confirmed present and gitignored at `.gitignore:114`) before removing `docker/`.
- [ ] Run `docker compose -f docker/compose.yaml -f docker/compose.dev.yaml -f docker/compose.cms-dev.yaml down -v` to stop and remove WordPress/MariaDB/Caddy containers and volumes.
- [ ] Remove `apps/cms/`, `docker/`, `.backups/`, and WordPress-only root scripts (`cms-backup*.mjs`, `cms-restore.mjs`, `ensure-docker-env.mjs`, `export-wp-to-content.mjs`, `start-all.mjs`, root compose/WP scripts in `package.json`).

### Phase 3: Remove WPGraphQL From Frontend & Styles
- [ ] Remove `packages/styles/context-role/_wp-editor.scss` and `styles:wp-editor` build step from `package.json`.
- [ ] Remove WordPress GraphQL runtime/fallback paths and env vars from `apps/frontend/nuxt.config.ts`, `composables/useWordPress.ts` (refactor to pure `useContent` / content-store API), `static-routes.mjs`, `static-deploy-plan.mjs`, `static-deploy-bunny.mjs`, and `.env.deploy.example`.
- [ ] Audit `apps/frontend/components/content/` and composables for dead WP-only helpers or container Dockerfiles no longer needed after static/content-store graduation.

### Phase 4: Multi-Repo Split & Documentation Update
- [ ] Update `AGENTS.md`, `README.md`, `TODO.md`, and `.github/` instructions to reflect frontend-only `my-website` + `tailless`.
- [ ] Plan and execute repo extraction: `tailless-spec` (schema + fixtures), `tailless-editor` (Vue + Rust workspace), `my-website-content` (`content/` corpus + media), and pure frontend `my-website`.
- [ ] Run `corepack pnpm check && corepack pnpm build && corepack pnpm static:generate:content && corepack pnpm inspect:static` after removal cleanly passes.

## Ready for Human QA
- Confirm `~/work/my-website-wordpress-backups/` contains everything needed before authorizing final teardown/deletion in Phase 2 (`docker compose down -v` and deleting `apps/cms/`, `docker/`, `.backups/`, and WP code).

## Done
- [x] Run fresh `corepack pnpm backup:cms:public` and `corepack pnpm backup:cms:qa` while containers are live. — Completed 2026-12-05 (`content/2026-12-05T211809Z` and `qa/2026-12-05T211824Z`).
- [x] Export all seven Docker volumes (`db-data`, `db-dev-data`, `wordpress-core`, `wordpress-dev-core`, `wordpress-dev-uploads`, `caddy-config`, `caddy-data`) as compressed `.tar.gz` archives into `~/work/my-website-wordpress-backups/docker-volumes/` and capture `docker-state.txt`. — Exported and verified all 7 `.tar.gz` archives with `tar -tzf`.
- [x] Copy `apps/cms/`, `docker/` (including `.env` and `private-plugins/`), `.backups/cms/`, and WordPress root scripts into `~/work/my-website-wordpress-backups/` with a `MANIFEST.md` restore guide. — Archive total 4.5G verified at `~/work/my-website-wordpress-backups/`.
