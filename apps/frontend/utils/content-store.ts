import type {
  FooterSettings,
  GutenbergBlock,
  HomePageContent,
  SiteLink,
  TestimonialsTexture,
  WordPressCaseStudy,
  WordPressPage,
  WordPressPost,
  WordPressPostsPage,
} from '~/types/wordpress';
import { decodeHtmlEntities } from '~/utils/block-html';
import {
  buildFeaturedMediaFromAsset,
  compileContentGraph,
  formatAssetSrcSet,
  renderSpansToHtml,
  resolveLinkHref,
  toFrontendMediaUrl,
  type ContentGraph,
  type SiteSettingsFile,
  type Span,
} from '~/utils/content-graph';

const postModules = import.meta.glob<ContentGraph>(
  '#content/posts/*.json',
  { import: 'default' },
);
const caseStudyModules = import.meta.glob<ContentGraph>(
  '#content/case-studies/*.json',
  { import: 'default' },
);
const pageModules = import.meta.glob<ContentGraph>(
  '#content/pages/*.json',
  { import: 'default' },
);
const siteSettingsModules = import.meta.glob<SiteSettingsFile>(
  '#content/site-settings.json',
  { import: 'default', eager: true },
);

const VALID_TEXTURES = new Set<TestimonialsTexture>([
  'none',
  'dots',
  'paper_grid',
  'paper_grid_ink',
  'paper_grid_signal_dots',
  'blueprint',
  'scanline',
]);

function slugFromModulePath(modulePath: string): string {
  return (
    modulePath
      .split('/')
      .pop()
      ?.replace(/\.json$/i, '') ?? ''
  );
}

async function readDevJsonFromDisk<T>(modulePath: string): Promise<T> {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const cwd = process.cwd();
  const repoRoot = cwd.endsWith(path.join('apps', 'frontend'))
    ? path.resolve(cwd, '../..')
    : cwd;
  let contentRoot = path.join(repoRoot, 'content');
  try {
    const cfgDir = useRuntimeConfig().contentDir;
    if (typeof cfgDir === 'string' && cfgDir.trim()) {
      contentRoot = cfgDir;
    }
  } catch {
    // Fallback to repoRoot/content outside Nuxt setup.
  }
  const match = /(?:posts|case-studies|pages)\/[^/]+\.json$|site-settings\.json$/.exec(
    modulePath,
  );
  const rel = match ? match[0] : modulePath.replace(/^(?:\.\.\/)+content\//, '');
  const absPath = path.resolve(contentRoot, rel);
  return JSON.parse(await fs.readFile(absPath, 'utf8')) as T;
}

function findModuleBySlug(
  modules: Record<string, () => Promise<ContentGraph>>,
  slug: string,
): (() => Promise<ContentGraph>) | null {
  const exactSuffix = `/${slug}.json`;
  for (const [modulePath, loader] of Object.entries(modules)) {
    if (
      modulePath.endsWith(exactSuffix) ||
      slugFromModulePath(modulePath) === slug
    ) {
      return import.meta.dev && import.meta.server
        ? () => readDevJsonFromDisk<ContentGraph>(modulePath)
        : loader;
    }
  }
  return null;
}

async function loadAllGraphs(
  modules: Record<string, () => Promise<ContentGraph>>,
): Promise<ContentGraph[]> {
  const entries = await Promise.all(
    Object.entries(modules).map(([modulePath, loader]) =>
      import.meta.dev && import.meta.server
        ? readDevJsonFromDisk<ContentGraph>(modulePath)
        : loader(),
    ),
  );
  return entries.sort((a, b) => {
    const timeA = a.doc.date ? Date.parse(a.doc.date) : 0;
    const timeB = b.doc.date ? Date.parse(b.doc.date) : 0;
    if (timeB !== timeA) return timeB - timeA;
    return a.doc.slug.localeCompare(b.doc.slug);
  });
}

function stripHtmlTags(value: string | null | undefined): string {
  return (value ?? '').replace(/<[^>]*>/g, '').trim();
}

function formatDisplayDate(rawDate: string | undefined): string {
  if (!rawDate) return '';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return rawDate;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

async function normalizeInlineCodeHtml(
  html: string | null | undefined,
): Promise<string> {
  if (!html) return '';
  if (!/<code\b/i.test(html)) return html;
  const { highlightInlineCodeHtml } = await import('~/utils/inline-code');
  return (await highlightInlineCodeHtml(html)) ?? html;
}

function buildKnownSlugRoutes(): Map<string, string> {
  const routes = new Map<string, string>([
    ['home', '/'],
    ['about', '/about'],
    ['now', '/now'],
    ['writing', '/writing'],
    ['side-projects', '/side-projects'],
  ]);
  for (const modulePath of Object.keys(postModules)) {
    const slug = slugFromModulePath(modulePath);
    if (slug) routes.set(slug, `/writing/${slug}`);
  }
  for (const modulePath of Object.keys(caseStudyModules)) {
    const slug = slugFromModulePath(modulePath);
    if (slug) routes.set(slug, `/case-studies/${slug}`);
  }
  return routes;
}

function normalizeInternalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '#';
  if (trimmed.startsWith('media/')) {
    return `/${trimmed}`;
  }
  if (
    trimmed.startsWith('#') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    const [pathAndSearch, hash = ''] = trimmed.split('#');
    const [pathname = '/', search = ''] = (pathAndSearch ?? '/').split('?');
    const cleanPath = pathname.replace(/\/+$/, '') || '/';
    const single = cleanPath.replace(/^\/+/, '');
    if (single && !single.includes('/')) {
      const mapped = buildKnownSlugRoutes().get(single);
      if (mapped) {
        return `${mapped}${search ? `?${search}` : ''}${hash ? `#${hash}` : ''}`;
      }
    }
    return `${cleanPath}${search ? `?${search}` : ''}${hash ? `#${hash}` : ''}`;
  }
  return trimmed;
}

async function compileAndHighlightBlocks(
  graph: ContentGraph,
): Promise<GutenbergBlock[]> {
  const rawBlocks = compileContentGraph(graph);
  return Promise.all(
    rawBlocks.map(async (block) => ({
      ...block,
      renderedHtml: await normalizeInlineCodeHtml(
        normalizeHtmlInternalLinks(block.renderedHtml),
      ),
    })),
  );
}

function normalizeHtmlInternalLinks(html: string | null | undefined): string {
  if (!html || !html.includes('href=')) return html ?? '';
  return html.replace(
    /\bhref=(["'])([^"']+)\1/gi,
    (_match, quote: string, href: string) =>
      `href=${quote}${normalizeInternalUrl(href)}${quote}`,
  );
}

function normalizeSiteLinks(
  links: Array<{ label?: string | null; url?: string | null }> = [],
): SiteLink[] {
  return links
    .map((link) => ({
      label: stripHtmlTags(link.label),
      url: normalizeInternalUrl(link.url ?? ''),
    }))
    .filter((link) => Boolean(link.label) && Boolean(link.url));
}

function toWordPressPostShell(graph: ContentGraph): WordPressPost {
  const featuredAsset = graph.doc.featured
    ? graph.assets[graph.doc.featured]
    : null;
  const featuredMedia = buildFeaturedMediaFromAsset(featuredAsset);

  return {
    id: graph.doc.id,
    slug: graph.doc.slug,
    date: formatDisplayDate(graph.doc.date),
    title: stripHtmlTags(graph.doc.title),
    excerpt: decodeHtmlEntities(stripHtmlTags(graph.doc.excerpt)),
    authorName: stripHtmlTags(graph.doc.author ?? ''),
    featuredMedia,
    canonicalUrl: graph.doc.canonicalUrl ?? null,
    blocks: [],
  };
}

function toWordPressCaseStudyShell(graph: ContentGraph): WordPressCaseStudy {
  const featuredAsset = graph.doc.featured
    ? graph.assets[graph.doc.featured]
    : null;
  const featuredMedia = buildFeaturedMediaFromAsset(featuredAsset);
  const sw = graph.doc.selectedWork ?? {};

  return {
    id: graph.doc.id,
    slug: graph.doc.slug,
    title: stripHtmlTags(graph.doc.title),
    excerpt: decodeHtmlEntities(stripHtmlTags(graph.doc.excerpt)),
    featuredMedia,
    selectedWorkLayout:
      ((sw.layout ?? graph.doc.selectedWorkLayout) as WordPressCaseStudy['selectedWorkLayout']) ?? null,
    selectedWorkTextAlign:
      ((sw.textAlign ?? graph.doc.selectedWorkTextAlign) as WordPressCaseStudy['selectedWorkTextAlign']) ?? null,
    selectedWorkPractice: sw.practice ?? graph.doc.selectedWorkPractice ?? null,
    selectedWorkEngagementContext:
      sw.engagementContext ?? graph.doc.selectedWorkEngagementContext ?? null,
    selectedWorkPhotoTreatment:
      ((sw.photoTreatment ?? graph.doc.selectedWorkPhotoTreatment) as WordPressCaseStudy['selectedWorkPhotoTreatment']) ??
      null,
    blocks: [],
  };
}

function getPageSlugFromUri(uri: string): string {
  const trimmed = uri.trim().replace(/^\/+|\/+$/g, '');
  if (!trimmed) return 'home';
  return trimmed.split('/').at(-1) ?? trimmed;
}

function plainTextFromSpans(spans: Span[] = []): string {
  return spans
    .map((span) =>
      'text' in span && typeof span.text === 'string'
        ? span.text
        : 'label' in span && typeof span.label === 'string'
          ? span.label
          : '',
    )
    .join('')
    .replace(/\u00a0/g, ' ')
    .trim();
}

function findGroupByRole(
  graph: ContentGraph | null,
  role: string,
): { children?: string[]; style?: Record<string, unknown> } | null {
  if (!graph) return null;
  for (const id of graph.doc.children ?? []) {
    const node = graph.nodes[id];
    if (node?.type === 'group' && node.style?.role === role) {
      return node;
    }
  }
  for (const node of Object.values(graph.nodes)) {
    if (node.type === 'group' && node.style?.role === role) {
      return node;
    }
  }
  return null;
}

export async function queryHomePageContentFromContent(): Promise<HomePageContent> {
  const loader = findModuleBySlug(pageModules, 'home');
  const graph = loader ? await loader() : null;
  const doc = graph?.doc;

  const heroGroup = findGroupByRole(graph, 'hero');
  const testimonialsGroup = findGroupByRole(graph, 'testimonials');
  const sideProjectsGroup = findGroupByRole(graph, 'side-projects');

  let heroTaglineFromGroup = '';
  let heroAssetFromGroup: (typeof graph extends null ? never : NonNullable<typeof graph>['assets'][string]) | null =
    null;
  const quickLinksFromGroup: Array<{ label: string; url: string }> = [];

  for (const childId of heroGroup?.children ?? []) {
    const node = graph?.nodes[childId];
    if (!node) continue;
    if (node.type === 'image' && !heroAssetFromGroup) {
      const assetId = typeof node.asset === 'string' ? node.asset : '';
      heroAssetFromGroup = (assetId && graph?.assets[assetId]) || null;
    } else if (node.type === 'paragraph' && !heroTaglineFromGroup) {
      heroTaglineFromGroup = plainTextFromSpans(node.inline);
    } else if (node.type === 'repeater') {
      const items = Array.isArray(node.items) ? (node.items as Record<string, unknown>[]) : [];
      for (const item of items) {
        const label = String(item.label ?? item.title ?? '').trim();
        const url = resolveLinkHref(item.link ?? item.url);
        if (label && url) {
          quickLinksFromGroup.push({ label, url });
        }
      }
    }
  }

  const testimonialsFromGroup = (testimonialsGroup?.children ?? [])
    .map((childId) => graph?.nodes[childId])
    .filter(
      (node): node is NonNullable<typeof node> =>
        Boolean(node && node.type === 'group' && node.contract === 'testimonial'),
    )
    .map((node) => {
      const quoteText = (node.children ?? [])
        .map((id) => graph?.nodes[id])
        .filter((child): child is NonNullable<typeof child> => Boolean(child))
        .map((child) => plainTextFromSpans(child.inline))
        .filter(Boolean)
        .join('\n\n');
      const fields = (node.fields ?? {}) as Record<string, unknown>;
      return {
        quote: stripHtmlTags(quoteText),
        name: stripHtmlTags(String(fields.name ?? '')),
        role: stripHtmlTags(String(fields.role ?? '')),
        organization: stripHtmlTags(String(fields.organization ?? '')),
      };
    })
    .filter((item) => Boolean(item.quote) && Boolean(item.name));

  let sideProjectsHeadingFromGroup = '';
  for (const childId of sideProjectsGroup?.children ?? []) {
    const node = graph?.nodes[childId];
    if (node && (node.type === 'heading' || node.type === 'paragraph')) {
      const text = plainTextFromSpans(node.inline);
      if (text) {
        sideProjectsHeadingFromGroup = text;
        break;
      }
    }
  }

  const quickLinks = normalizeSiteLinks(quickLinksFromGroup);
  const employerTestimonials = testimonialsFromGroup;

  const groupTexture = testimonialsGroup?.style?.texture as
    | TestimonialsTexture
    | undefined;
  const rawTexture =
    groupTexture ?? doc?.testimonialsTexture ?? doc?.homepageTestimonialsTexture;
  const testimonialsTexture: TestimonialsTexture =
    rawTexture && VALID_TEXTURES.has(rawTexture) ? rawTexture : 'dots';

  const heroAsset =
    heroAssetFromGroup ??
    (doc?.heroPortrait && graph?.assets[doc.heroPortrait]
      ? graph.assets[doc.heroPortrait]
      : null);

  return {
    aboutTagline:
      stripHtmlTags(heroTaglineFromGroup || doc?.aboutTagline) ||
      'This is the website of Aslan French, design technologist and researcher.',
    quickLinks: quickLinks.length
      ? quickLinks
      : [
          { label: 'Important Link 1', url: '#' },
          { label: 'Important Link 2', url: '#' },
          { label: 'Important Link 3', url: '#' },
          { label: 'Important Link 4', url: '#' },
        ],
    employerTestimonials,
    testimonialsTexture,
    sideProjectsHeading:
      stripHtmlTags(
        sideProjectsHeadingFromGroup ||
          doc?.sideProjectsHeading ||
          doc?.homepageSideProjectsHeading,
      ) || 'Experiments, prototypes, and smaller builds.',
    heroPortrait: heroAsset ? toFrontendMediaUrl(heroAsset.src) : null,
    heroPortraitSrcSet: heroAsset ? formatAssetSrcSet(heroAsset) || null : null,
    heroPortraitAlt: heroAsset ? stripHtmlTags(heroAsset.alt) || null : null,
    seoDescription:
      stripHtmlTags(doc?.seoDescription) ||
      'Homepage description fallback — add the Home page SEO description.',
  };
}

export async function queryPageSeoDescriptionFromContent(
  uri: string,
): Promise<string> {
  const page = await queryWordPressPageByUriFromContent(uri);
  return (
    page?.seoDescription ||
    'Page description fallback — add a route-specific SEO description.'
  );
}

export async function queryWordPressPageByUriFromContent(
  uri: string,
): Promise<WordPressPage | null> {
  const slug = getPageSlugFromUri(uri);
  let loader = findModuleBySlug(pageModules, slug);

  if (!loader) {
    const pages = await loadAllGraphs(pageModules);
    const normalizedUri = uri.trim().replace(/\/+$/, '') || '/';
    const matched = pages.find((page) => {
      const candidateUri = (page.doc.uri ?? `/${page.doc.slug}`).replace(
        /\/+$/,
        '',
      );
      return (candidateUri || '/') === normalizedUri;
    });
    if (!matched) return null;
    loader = async () => matched;
  }

  const graph = await loader();
  const blocks = await compileAndHighlightBlocks(graph);

  const rawNowHtml =
    Array.isArray(graph.doc.nowBlocks) && graph.doc.nowBlocks.length
      ? graph.doc.nowBlocks
          .filter((block) => (block.inline?.length ?? 0) > 0)
          .map(
            (block) =>
              `<p>${renderSpansToHtml(block.inline ?? [], graph.assets)}</p>`,
          )
          .join('\n')
      : graph.doc.nowContent;

  return {
    id: graph.doc.id,
    slug: graph.doc.slug,
    uri: graph.doc.uri ?? `/${graph.doc.slug}/`,
    title: stripHtmlTags(graph.doc.title),
    displayHeading: stripHtmlTags(graph.doc.displayHeading),
    displayDescription: stripHtmlTags(graph.doc.displayDescription),
    seoDescription: stripHtmlTags(graph.doc.seoDescription),
    nowContent: await normalizeInlineCodeHtml(
      normalizeHtmlInternalLinks(rawNowHtml),
    ),
    blocks,
  };
}

export async function queryFooterSettingsFromContent(): Promise<FooterSettings> {
  const settings =
    import.meta.dev && import.meta.server
      ? await readDevJsonFromDisk<SiteSettingsFile>(
          'content/site-settings.json',
        )
      : Object.values(siteSettingsModules)[0];
  const doc = settings?.doc;
  const footer = settings?.footer;
  const links = normalizeSiteLinks(doc?.footerLinks ?? footer?.links);

  return {
    heading:
      stripHtmlTags(doc?.footerHeading ?? footer?.heading) ||
      'Bottom line, still up front.',
    body:
      stripHtmlTags(doc?.footerBody ?? footer?.body) ||
      'A small footer for global links, contact paths, and project context.',
    links,
    note: stripHtmlTags(doc?.footerNote ?? footer?.note),
  };
}

export async function queryWordPressPostsPageFromContent(
  first = 12,
  after?: string | null,
): Promise<WordPressPostsPage> {
  const allPosts = await loadAllGraphs(postModules);
  const startIndex =
    after && after.startsWith('offset:')
      ? Number.parseInt(after.slice('offset:'.length), 10) || 0
      : 0;
  const endIndex = startIndex + Math.max(first, 0);
  const slice = allPosts.slice(startIndex, endIndex);
  const hasNextPage = endIndex < allPosts.length;

  return {
    posts: slice.map(toWordPressPostShell),
    pageInfo: {
      hasNextPage,
      endCursor: hasNextPage ? `offset:${endIndex}` : null,
    },
  };
}

export async function queryAllWordPressPostsPageFromContent(): Promise<WordPressPostsPage> {
  const allPosts = await loadAllGraphs(postModules);
  return {
    posts: allPosts.map(toWordPressPostShell),
    pageInfo: {
      hasNextPage: false,
      endCursor: null,
    },
  };
}

export async function queryWordPressPostsFromContent(
  first = 12,
): Promise<WordPressPost[]> {
  const page = await queryWordPressPostsPageFromContent(first);
  return page.posts;
}

export async function queryWordPressCaseStudiesFromContent(
  first = 12,
): Promise<WordPressCaseStudy[]> {
  const allCaseStudies = await loadAllGraphs(caseStudyModules);
  return allCaseStudies.slice(0, first).map(toWordPressCaseStudyShell);
}

export async function queryWordPressPostBySlugFromContent(
  slug: string,
): Promise<WordPressPost | null> {
  const loader = findModuleBySlug(postModules, slug);
  if (!loader) return null;
  const graph = await loader();
  return {
    ...toWordPressPostShell(graph),
    blocks: await compileAndHighlightBlocks(graph),
  };
}

export async function queryWordPressPostShellBySlugFromContent(
  slug: string,
): Promise<WordPressPost | null> {
  const loader = findModuleBySlug(postModules, slug);
  if (!loader) return null;
  const graph = await loader();
  return toWordPressPostShell(graph);
}

export async function queryWordPressPostBlocksBySlugFromContent(
  slug: string,
): Promise<GutenbergBlock[] | null> {
  const loader = findModuleBySlug(postModules, slug);
  if (!loader) return null;
  const graph = await loader();
  return compileAndHighlightBlocks(graph);
}

export async function queryWordPressCaseStudyBySlugFromContent(
  slug: string,
): Promise<WordPressCaseStudy | null> {
  const loader = findModuleBySlug(caseStudyModules, slug);
  if (!loader) return null;
  const graph = await loader();
  return {
    ...toWordPressCaseStudyShell(graph),
    blocks: await compileAndHighlightBlocks(graph),
  };
}

export async function queryWordPressCaseStudyShellBySlugFromContent(
  slug: string,
): Promise<WordPressCaseStudy | null> {
  const loader = findModuleBySlug(caseStudyModules, slug);
  if (!loader) return null;
  const graph = await loader();
  return toWordPressCaseStudyShell(graph);
}

export async function queryWordPressCaseStudyBlocksBySlugFromContent(
  slug: string,
): Promise<GutenbergBlock[] | null> {
  const loader = findModuleBySlug(caseStudyModules, slug);
  if (!loader) return null;
  const graph = await loader();
  return compileAndHighlightBlocks(graph);
}

export async function loadAnyContentGraphBySlug(
  slug: string,
): Promise<ContentGraph | null> {
  const loader =
    findModuleBySlug(caseStudyModules, slug) ??
    findModuleBySlug(postModules, slug) ??
    findModuleBySlug(pageModules, slug);
  return loader ? await loader() : null;
}

export function listAllContentGraphSlugs(): string[] {
  const slugs = new Set<string>();
  for (const collection of [caseStudyModules, postModules, pageModules]) {
    for (const modulePath of Object.keys(collection)) {
      const slug = slugFromModulePath(modulePath);
      if (slug) slugs.add(slug);
    }
  }
  return [...slugs].sort();
}
