---
attention: live
---
# Remove WordPress and Retire Local CMS Stack
Continues from: docs/active-spikes/content-graph-cms.md

## Purpose
Complete the transition from headless WordPress + Docker Compose + WPGraphQL to a pure Nuxt frontend repository (`my-website`) backed by `content-graph/0.1` documents authored in `tailless`, while preserving every database dump, uploaded media archive, custom plugin/theme, Docker config, private secret/plugin zip, and licensed font in an external recovery folder (`~/work/my-website-wordpress-backups/`).

## Decisions And Boundaries
- **Backup before removal**: Nothing is deleted from `my-website` or torn down in Docker until fresh public and QA backups, raw Docker volume archives, `apps/cms/`, `docker/`, `.backups/`, and WordPress-specific scripts are verified inside `~/work/my-website-wordpress-backups/`.
- **Private material stays outside git**: `docker/.env` and `docker/private-plugins/advanced-custom-fields-pro.zip` contain credentials or commercial plugins and must remain only in the external local backup folder, never committed to public git.
- **Preserve licensed hero font sources**: `docker/private-plugins/Bodoni-Z37.woff2` and `docker/private-plugins/Edwardian-Script-ITC.woff2` are source copies for `apps/frontend/public/fonts/` (`--font-bodoni`, `--font-edwardian`). Keep their external backup intact and ensure removing `docker/` never removes frontend fonts or breaks local setup docs.
- **Target multi-repo architecture** (for planning and phased execution):
  - `my-website`: pure Nuxt frontend, design tokens/styles (`packages/styles`), static build/deploy scripts (`apps/frontend`, Bunny deploy/inspect/preview).
  - `my-website-content`: content-graph JSON corpus and `content/media/` assets for this site, versioned in its own git repository.
  - `tailless-editor`: the desktop/browser block editor (`app/`, `crates/tailless-store`, `crates/tailless-cli`, `crates/tailless-mcp`), consuming the content spec.
  - `tailless-spec`: the standalone `content-graph` specification, JSON schema, and reference validation fixtures (consumable via git submodule or Nix flake).

## Inventory Of WordPress & Docker Artifacts To Remove Or Archive
1. **CMS runtime source & custom PHP/JS** (`apps/cms/`): `Dockerfile`, `config/`, `scripts/`, `assets/`, `wp-content/plugins/my-website-blocks/`, `wp-content/plugins/project-bootstrap/`, `wp-content/themes/my-website-editor-theme/`, installed `wp-graphql`, `wp-graphql-content-blocks`, `advanced-custom-fields-pro`, and local `wp-content/uploads/`.
2. **Docker infrastructure & private plugins** (`docker/`): `compose.yaml`, `compose.dev.yaml`, `compose.cms-dev.yaml`, `compose.prod.yaml`, `compose.maintenance.yaml`, `.env`, `.env.example`, `caddy/Caddyfile.dev`, `caddy/Caddyfile.prod`, and `private-plugins/`.
3. **Local CMS backup store** (`.backups/cms/`): timestamped `content/`, `qa/`, and `security-2026-10-24/` archives (~3.9 GiB).
4. **Docker containers & named volumes**: containers `my-website-cms-1`, `my-website-cms_dev-1`, `my-website-db-1`, `my-website-db_dev-1`, `my-website-proxy-1` and volumes `my-website_db-data`, `my-website_db-dev-data`, `my-website_wordpress-core`, `my-website_wordpress-dev-core`, `my-website_wordpress-dev-uploads`, `my-website_caddy-config`, `my-website_caddy-data`.
5. **Root scripts & WordPress tooling** (`package.json` & `scripts/`): `scripts/cms-backup.mjs`, `scripts/cms-backup-list.mjs`, `scripts/cms-restore.mjs`, `scripts/ensure-docker-env.mjs`, `scripts/export-wp-to-content.mjs`, `scripts/start-all.mjs`, plus `docker:*`, `cms:*`, `seed:*`, `backup:cms:*`, `restore:cms:*`, `start:cms:*`, `export:wp`, and `styles:wp-editor` scripts.
6. **Frontend & styles WordPress coupling**:
   - `packages/styles/context-role/_wp-editor.scss` and compiled `editor.css`.
   - `apps/frontend/nuxt.config.ts` WordPress GraphQL URL config and `NUXT_CONTENT_SOURCE=wordpress` branching.
   - `apps/frontend/composables/useWordPress.ts` (split/rename WordPress GraphQL queries vs `content-store` loader; clean up WP types/hosts in prefetch/static scripts).
   - `apps/frontend/scripts/static-routes.mjs`, `static-deploy-plan.mjs`, `static-deploy-bunny.mjs` WordPress host references (`cms.my-website.localhost`, `qa.cms.my-website.localhost`, `STATIC_MEDIA_SOURCE_BASE_URL`, `--source=wordpress`).
   - WordPress/CMS documentation across `AGENTS.md`, `README.md`, `.github/`, and historical CMS runbooks (archive/update once code removal lands).
