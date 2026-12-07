import type {
  EmployerTestimonial,
  FeaturedImage,
  GutenbergBlock,
  SiteLink,
  TestimonialsTexture,
  WordPressMediaSize,
} from '~/types/wordpress';

export type Span =
  | { type?: undefined; text: string; marks?: string[]; href?: string }
  | { type: 'footnoteRef'; note: string; label: string }
  | { type: 'inlineImage'; asset: string };

export interface GraphNode {
  id: string;
  type: string;
  parent?: string;
  children?: string[];
  inline?: Span[];
  caption?: Span[];
  citation?: Span[];
  style?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface GraphAssetSize {
  name?: string;
  src: string;
  width?: number;
  height?: number;
  mimeType?: string;
}

export interface GraphAssetSrcSetEntry {
  src: string;
  width?: number;
  descriptor?: string;
}

export interface GraphAsset {
  id: string;
  src: string;
  alt?: string;
  mimeType?: string;
  width?: number;
  height?: number;
  wpAttachmentId?: number;
  wpId?: number;
  fullSrc?: string;
  sizes?: GraphAssetSize[];
  srcset?: GraphAssetSrcSetEntry[];
}

export interface GraphSelectedWork {
  layout?: string | null;
  textAlign?: string | null;
  practice?: string | null;
  engagementContext?: string | null;
  photoTreatment?: string | null;
}

export interface GraphDoc {
  schema: string;
  id: string;
  kind: 'post' | 'case-study' | 'caseStudy' | 'page' | 'settings' | string;
  slug: string;
  title: string;
  uri?: string;
  date?: string;
  author?: string;
  excerpt?: string;
  canonicalUrl?: string;
  featured?: string;
  displayHeading?: string;
  displayDescription?: string;
  seoDescription?: string;
  nowContent?: string;
  nowBlocks?: Array<{ type?: string; inline?: Span[] }>;
  selectedWork?: GraphSelectedWork;
  selectedWorkLayout?: string | null;
  selectedWorkTextAlign?: string | null;
  selectedWorkPractice?: string | null;
  selectedWorkEngagementContext?: string | null;
  selectedWorkPhotoTreatment?: string | null;
  aboutTagline?: string;
  quickLinks?: Array<{ label?: string | null; url?: string | null }>;
  employerTestimonials?: EmployerTestimonial[];
  testimonialsTexture?: TestimonialsTexture;
  homepageTestimonialsTexture?: TestimonialsTexture;
  sideProjectsHeading?: string;
  homepageSideProjectsHeading?: string;
  heroPortrait?: string;
  siteTitle?: string | null;
  siteDescription?: string | null;
  footerHeading?: string | null;
  footerBody?: string | null;
  footerLinks?: SiteLink[];
  footerNote?: string | null;
  children: string[];
  [key: string]: unknown;
}

export interface ContentGraph {
  doc: GraphDoc;
  nodes: Record<string, GraphNode>;
  assets: Record<string, GraphAsset>;
}

export interface SiteSettingsFile {
  doc?: GraphDoc;
  general?: {
    title?: string | null;
    description?: string | null;
  };
  footer?: {
    heading?: string | null;
    body?: string | null;
    links?: SiteLink[];
    note?: string | null;
  };
}

const BLOCK_NAMES: Record<string, string> = {
  paragraph: 'core/paragraph',
  heading: 'core/heading',
  list: 'core/list',
  listItem: 'core/list-item',
  image: 'core/image',
  gallery: 'core/gallery',
  group: 'core/group',
  columns: 'core/columns',
  column: 'core/column',
  code: 'core/code',
  quote: 'core/quote',
  pullquote: 'core/pullquote',
  embed: 'core/embed',
  video: 'core/video',
  audio: 'core/audio',
  file: 'core/file',
  table: 'core/table',
  details: 'core/details',
  accordion: 'core/accordion',
  accordionItem: 'core/accordion-item',
  separator: 'core/separator',
  footnotes: 'core/footnotes',
  repeater: 'tailless/repeater',
  collection: 'tailless/collection',
};

export function resolveLinkHref(raw: unknown): string {
  if (typeof raw === 'string') return raw.trim();
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.url === 'string' && obj.url.trim()) return obj.url.trim();
    if (typeof obj.docId === 'string' && obj.docId.trim()) return `/${obj.docId.trim().replace(/^\/+|\/+$/g, '')}`;
  }
  return '';
}

const MARK_TAGS: Record<string, string> = {
  strong: 'strong',
  em: 'em',
  code: 'code',
  sub: 'sub',
  sup: 'sup',
  s: 's',
  u: 'u',
  underline: 'u',
  kbd: 'kbd',
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function classes(...parts: unknown[]): string {
  return parts
    .filter(
      (part): part is string => typeof part === 'string' && part.length > 0,
    )
    .join(' ');
}

function hasClassToken(node: GraphNode | undefined, token: string): boolean {
  const raw = node?.style?.className;
  return typeof raw === 'string' && raw.split(/\s+/).includes(token);
}

function isHorizontalGroup(node: GraphNode | undefined): boolean {
  return Boolean(
    node?.type === 'group' &&
      (node.style?.layout === 'horizontal' ||
        node.style?.treatment === 'media-text' ||
        hasClassToken(node, 'is-layout-flex') ||
        hasClassToken(node, 'is-style-timeline')),
  );
}

export function toFrontendMediaUrl(src: string | null | undefined): string {
  if (!src) return '';
  if (src.startsWith('media/')) return `/${src}`;
  return src;
}

function isLegacyBakedHalftone(value: string | null | undefined): boolean {
  return /-halftone-\d+w(?:-[a-f0-9]+)?\./i.test(value ?? '');
}

export function formatAssetSrcSet(asset: GraphAsset): string {
  if (asset.srcset?.length) {
    return asset.srcset
      .filter((entry) => !isLegacyBakedHalftone(entry.src))
      .map(
        (entry) =>
          `${toFrontendMediaUrl(entry.src)}${
            entry.descriptor
              ? ` ${entry.descriptor}`
              : entry.width
                ? ` ${entry.width}w`
                : ''
          }`,
      )
      .join(', ');
  }

  if (asset.sizes?.length) {
    const entries = asset.sizes
      .filter(
        (size) => size.src && size.width && !isLegacyBakedHalftone(size.src),
      )
      .map((size) => `${toFrontendMediaUrl(size.src)} ${size.width}w`);

    if (asset.width) {
      entries.unshift(`${toFrontendMediaUrl(asset.src)} ${asset.width}w`);
    }

    return [...new Set(entries)].join(', ');
  }

  return '';
}

export function buildFeaturedMediaFromAsset(
  asset?: GraphAsset | null,
): FeaturedImage | null {
  if (!asset?.src) {
    return null;
  }

  const sizes: WordPressMediaSize[] = (asset.sizes ?? [])
    .filter((size) => !isLegacyBakedHalftone(size.src))
    .map((size) => ({
      name: size.name ?? null,
      sourceUrl: toFrontendMediaUrl(size.src),
      width: size.width ?? null,
      height: size.height ?? null,
      mimeType: size.mimeType ?? null,
    }));
  const srcSet = formatAssetSrcSet(asset);

  return {
    id: asset.id,
    sourceUrl: toFrontendMediaUrl(asset.src),
    srcSet: srcSet || null,
    altText: asset.alt ?? '',
    mediaDetails: {
      width: asset.width ?? null,
      height: asset.height ?? null,
      sizes: sizes.length ? sizes : null,
    },
  };
}

export function renderSpansToHtml(
  spans: Span[] = [],
  assets: Record<string, GraphAsset> = {},
): string {
  return spans
    .map((span) => {
      if (span.type === 'footnoteRef') {
        return `<sup data-fn="${escapeHtml(span.note)}" class="fn"><a href="#${escapeHtml(span.note)}" id="${escapeHtml(span.note)}-link">${escapeHtml(span.label)}</a></sup>`;
      }

      if (span.type === 'inlineImage') {
        const asset = assets[span.asset];
        return asset
          ? `<img src="${escapeHtml(toFrontendMediaUrl(asset.src))}" alt="${escapeHtml(asset.alt ?? '')}">`
          : '';
      }

      let html = escapeHtml(span.text).replace(/\n/g, '<br>');

      for (const mark of span.marks ?? []) {
        if (mark.startsWith('highlight')) {
          const className = mark.split(':')[1];
          const classAttr =
            className && className !== 'default'
              ? ` class="${escapeHtml(className)}"`
              : '';
          html = `<mark${classAttr}>${html}</mark>`;
        } else if (MARK_TAGS[mark]) {
          html = `<${MARK_TAGS[mark]}>${html}</${MARK_TAGS[mark]}>`;
        }
      }

      return span.href
        ? `<a href="${escapeHtml(span.href)}">${html}</a>`
        : html;
    })
    .join('');
}

function normalizeImageWidthPx(raw: unknown): string | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return `${Math.round(raw)}px`;
  }
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d+(?:\.\d+)?%$/.test(trimmed)) {
    const pct = Number.parseFloat(trimmed);
    return `${Math.round((pct / 100) * 680)}px`;
  }
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    return `${Math.round(Number.parseFloat(trimmed))}px`;
  }
  return trimmed;
}

export function compileContentGraph(graph: ContentGraph): GutenbergBlock[] {
  const { nodes, assets } = graph;
  const blocks: GutenbergBlock[] = [];
  const inlineHtml = (spans: Span[] = []) => renderSpansToHtml(spans, assets);

  const align = (node: GraphNode) =>
    typeof node.style?.align === 'string' && node.style.align
      ? `align${node.style.align}`
      : '';
  const childHtml = (node: GraphNode) =>
    (node.children ?? [])
      .map((id) => (nodes[id] ? html(nodes[id]!) : ''))
      .filter(Boolean)
      .join('\n');

  function renderImgTag(
    asset: GraphAsset,
    options: { inGallery?: boolean; widthPx?: string | null } = {},
  ): string {
    const wpId = asset.wpAttachmentId ?? asset.wpId;
    const srcset = formatAssetSrcSet(asset);
    const attrs = [
      options.inGallery && wpId ? `data-id="${wpId}"` : '',
      `src="${escapeHtml(toFrontendMediaUrl(asset.src))}"`,
      srcset ? `srcset="${escapeHtml(srcset)}"` : '',
      `alt="${escapeHtml(asset.alt ?? '')}"`,
      asset.width ? `width="${asset.width}"` : '',
      asset.height ? `height="${asset.height}"` : '',
      options.widthPx
        ? `style="width:${escapeHtml(options.widthPx)};height:auto"`
        : '',
      wpId ? `class="wp-image-${wpId}"` : '',
    ].filter(Boolean);

    return `<img ${attrs.join(' ')}/>`;
  }

  function imageHtml(node: GraphNode, inGallery = false): string {
    const asset = assets[node.asset as string];
    if (!asset) return '';

    const widthPx = normalizeImageWidthPx(node.style?.width);
    const resizedClass = widthPx ? 'is-resized' : '';
    const size = node.style?.sizeSlug ? `size-${node.style.sizeSlug}` : '';
    let img = renderImgTag(asset, { inGallery, widthPx });

    const linkHref =
      typeof node.href === 'string' && node.href
        ? node.href
        : asset.fullSrc
          ? toFrontendMediaUrl(asset.fullSrc)
          : '';

    if (linkHref) {
      img = `<a href="${escapeHtml(linkHref)}">${img}</a>`;
    }

    const caption = node.caption?.length
      ? `<figcaption class="wp-element-caption">${inlineHtml(node.caption)}</figcaption>`
      : '';

    return `<figure class="${classes(
      'wp-block-image',
      size,
      align(node),
      resizedClass,
      node.style?.className,
    )}">${img}${caption}</figure>`;
  }

  function html(node: GraphNode): string {
    const className = node.style?.className;

    switch (node.type) {
      case 'paragraph':
        return `<p class="${classes(className, 'wp-block-paragraph')}">${inlineHtml(node.inline)}</p>`;

      case 'heading': {
        const level = Math.min(Math.max(Number(node.level ?? 2), 1), 6);
        const anchor =
          typeof node.anchor === 'string' && node.anchor
            ? ` id="${escapeHtml(node.anchor)}"`
            : '';
        return `<h${level} class="${classes('wp-block-heading', className)}"${anchor}>${inlineHtml(node.inline)}</h${level}>`;
      }

      case 'list': {
        const tag = node.ordered ? 'ol' : 'ul';
        return `<${tag} class="${classes('wp-block-list', className)}">\n${childHtml(node)}\n</${tag}>`;
      }

      case 'listItem':
        return `<li>${inlineHtml(node.inline)}${node.children?.length ? `\n${childHtml(node)}` : ''}</li>`;

      case 'image':
        return imageHtml(node, nodes[node.parent ?? '']?.type === 'gallery');

      case 'gallery': {
        if (node.style?.layout === 'masonry') {
          const columns = Number(node.style?.columns ?? 3);
          return `<div class="${classes('wp-block-my-website-mega-gallery', align(node), className)}" data-columns="${columns}">\n${childHtml(node)}\n</div>`;
        }
        const columns = node.style?.columns
          ? `columns-${node.style.columns}`
          : 'columns-default';
        const cropped =
          node.style?.isCropped === false || node.style?.imageCrop === false
            ? ''
            : 'is-cropped';
        const caption = node.caption?.length
          ? `<figcaption class="blocks-gallery-caption wp-element-caption">${inlineHtml(node.caption)}</figcaption>`
          : '';
        return `<figure class="${classes('wp-block-gallery', align(node), 'has-nested-images', columns, cropped, className, 'is-layout-flex')}">\n${childHtml(node)}\n${caption}</figure>`;
      }

      case 'group': {
        if (isHorizontalGroup(node)) {
          const treatmentCls =
            node.style?.treatment === 'media-text'
              ? 'is-treatment-media-text'
              : '';
          const mediaPosCls =
            node.style?.mediaPosition === 'right'
              ? 'has-media-on-the-right'
              : '';
          const vAlignCls =
            node.style?.verticalAlignment === 'top'
              ? 'are-vertically-aligned-top'
              : node.style?.verticalAlignment === 'bottom'
                ? 'are-vertically-aligned-bottom'
                : node.style?.verticalAlignment === 'center'
                  ? 'are-vertically-aligned-center'
                  : '';
          const surfaceCls =
            typeof node.style?.backgroundColor === 'string' &&
            node.style.backgroundColor
              ? 'has-surface'
              : '';
          return `<div class="${classes('wp-block-columns', align(node), treatmentCls, mediaPosCls, vAlignCls, surfaceCls, className, 'is-layout-flex')}">\n${childHtml(node)}\n</div>`;
        }
        if (isHorizontalGroup(node.parent ? nodes[node.parent] : undefined)) {
          const width =
            typeof node.style?.width === 'string' && node.style.width
              ? ` style="flex-basis:${escapeHtml(node.style.width)}"`
              : '';
          return `<div class="${classes('wp-block-column', className, 'is-layout-flow')}"${width}>\n${childHtml(node)}\n</div>`;
        }
        return `<div class="${classes('wp-block-group', align(node), className)}"><div class="wp-block-group__inner-container is-layout-flow">\n${childHtml(node)}\n</div></div>`;
      }

      case 'columns':
        return `<div class="${classes('wp-block-columns', align(node), className, 'is-layout-flex')}">\n${childHtml(node)}\n</div>`;

      case 'column': {
        const width =
          typeof node.style?.width === 'string' && node.style.width
            ? ` style="flex-basis:${escapeHtml(node.style.width)}"`
            : '';
        return `<div class="${classes('wp-block-column', className, 'is-layout-flow')}"${width}>\n${childHtml(node)}\n</div>`;
      }

      case 'code': {
        const language = node.language ? `language-${node.language}` : '';
        return `<pre class="${classes('wp-block-code', language, className)}"><code>${escapeHtml(String(node.text ?? ''))}</code></pre>`;
      }

      case 'quote': {
        const cite = node.citation?.length
          ? `<cite>${inlineHtml(node.citation)}</cite>`
          : '';
        return `<blockquote class="${classes('wp-block-quote', align(node), className)}">\n${childHtml(node)}\n${cite}</blockquote>`;
      }

      case 'pullquote': {
        const cite = node.citation?.length
          ? `<cite>${inlineHtml(node.citation)}</cite>`
          : '';
        return `<figure class="${classes('wp-block-pullquote', align(node), className)}"><blockquote><p>${inlineHtml(node.inline)}</p>${cite}</blockquote></figure>`;
      }

      case 'embed': {
        const provider = node.provider
          ? `is-provider-${node.provider} wp-block-embed-${node.provider}`
          : '';
        const kind = node.kind ? `is-type-${node.kind}` : 'is-type-video';
        const caption = node.caption?.length
          ? `<figcaption class="wp-element-caption">${inlineHtml(node.caption)}</figcaption>`
          : '';
        return `<figure class="${classes('wp-block-embed', kind, provider, align(node), className)}"><div class="wp-block-embed__wrapper">\n${escapeHtml(String(node.url ?? ''))}\n</div>${caption}</figure>`;
      }

      case 'video': {
        const asset = assets[node.asset as string];
        if (!asset) return '';
        const dims = [
          asset.width ? `width="${asset.width}"` : '',
          asset.height ? `height="${asset.height}"` : '',
          asset.width && asset.height
            ? `style="aspect-ratio: ${asset.width} / ${asset.height};"`
            : '',
          node.poster
            ? `poster="${escapeHtml(toFrontendMediaUrl(String(node.poster)))}"`
            : '',
        ]
          .filter(Boolean)
          .join(' ');
        const caption = node.caption?.length
          ? `<figcaption class="wp-element-caption">${inlineHtml(node.caption)}</figcaption>`
          : '';
        return `<figure class="${classes('wp-block-video', align(node), className)}"><video ${dims} controls src="${escapeHtml(toFrontendMediaUrl(asset.src))}"></video>${caption}</figure>`;
      }

      case 'audio': {
        const asset = assets[node.asset as string];
        if (!asset) return '';
        const attrs = [
          'controls=""',
          `src="${escapeHtml(toFrontendMediaUrl(asset.src))}"`,
          typeof node.style?.preload === 'string' && node.style.preload
            ? `preload="${escapeHtml(node.style.preload)}"`
            : '',
          node.style?.loop ? 'loop=""' : '',
          node.style?.muted ? 'muted=""' : '',
        ]
          .filter(Boolean)
          .join(' ');
        const caption = node.caption?.length
          ? `<figcaption class="wp-element-caption">${inlineHtml(node.caption)}</figcaption>`
          : '';
        return `<figure class="${classes('wp-block-audio', align(node), className)}"><audio ${attrs}></audio>${caption}</figure>`;
      }

      case 'file': {
        const asset = assets[node.asset as string];
        if (!asset) return '';
        const url = toFrontendMediaUrl(asset.src);
        const label = node.inline?.length
          ? inlineHtml(node.inline)
          : escapeHtml(url.split('/').pop() || 'Download');
        const targetAttrs = node.openInNewTab
          ? ' target="_blank" rel="noreferrer noopener"'
          : '';
        const buttonLabel =
          typeof node.buttonLabel === 'string' && node.buttonLabel.trim()
            ? node.buttonLabel
            : 'Download';
        const buttonHtml =
          node.showDownloadButton === false
            ? ''
            : `<a href="${escapeHtml(url)}" class="wp-block-file__button wp-element-button" download=""${targetAttrs}>${escapeHtml(buttonLabel)}</a>`;
        return `<div class="${classes('wp-block-file', align(node), className)}"><a href="${escapeHtml(url)}"${targetAttrs}>${label}</a>${buttonHtml}</div>`;
      }

      case 'table': {
        type TableCell = { inline?: Span[]; tag?: string; align?: string };
        type TableRow = { cells?: TableCell[] };
        const renderSection = (
          tag: 'thead' | 'tbody' | 'tfoot',
          rows: TableRow[] | undefined,
          defaultCellTag: 'th' | 'td',
        ) => {
          if (!rows?.length) return '';
          const rowHtml = rows
            .map((row) => {
              const cellsHtml = (row.cells ?? [])
                .map((cell) => {
                  const cellTag = cell.tag === 'th' ? 'th' : defaultCellTag;
                  const alignAttr = cell.align
                    ? ` class="has-text-align-${escapeHtml(cell.align)}" data-align="${escapeHtml(cell.align)}"`
                    : '';
                  return `<${cellTag}${alignAttr}>${inlineHtml(cell.inline ?? [])}</${cellTag}>`;
                })
                .join('');
              return `<tr>${cellsHtml}</tr>`;
            })
            .join('');
          return `<${tag}>${rowHtml}</${tag}>`;
        };
        const headHtml = renderSection('thead', node.head as TableRow[] | undefined, 'th');
        const bodyHtml = renderSection('tbody', (node.body as TableRow[] | undefined) ?? [], 'td');
        const footHtml = renderSection('tfoot', node.foot as TableRow[] | undefined, 'td');
        const fixedCls = node.style?.fixedLayout ? 'has-fixed-layout' : '';
        const stripesCls = node.style?.stripes ? 'is-style-stripes' : '';
        const caption = node.caption?.length
          ? `<figcaption class="wp-element-caption">${inlineHtml(node.caption)}</figcaption>`
          : '';
        return `<figure class="${classes('wp-block-table', align(node), stripesCls, className)}"><table class="${fixedCls}">${headHtml}${bodyHtml}${footHtml}</table>${caption}</figure>`;
      }

      case 'details': {
        const openAttr = node.open ? ' open=""' : '';
        return `<details class="${classes('wp-block-details', align(node), className)}"${openAttr}><summary>${inlineHtml(node.inline)}</summary>\n${childHtml(node)}\n</details>`;
      }

      case 'accordion': {
        const autoclose = Boolean(node.autoclose);
        const ctx = escapeHtml(JSON.stringify({ autoclose, accordionItems: [] }));
        return `<div data-wp-context="${ctx}" data-wp-interactive="core/accordion" role="group" class="${classes('wp-block-accordion', align(node), className)}">\n${childHtml(node)}\n</div>`;
      }

      case 'accordionItem': {
        const openCls = node.open ? 'is-open' : '';
        const level = Math.min(Math.max(Number(node.level ?? 3), 2), 6);
        return `<div class="${classes('wp-block-accordion-item', openCls, className)}"><h${level} class="wp-block-accordion-heading"><button type="button" class="wp-block-accordion-heading__toggle" aria-expanded="${node.open ? 'true' : 'false'}"><span class="wp-block-accordion-heading__toggle-title">${inlineHtml(node.inline)}</span><span class="wp-block-accordion-heading__toggle-icon" aria-hidden="true">+</span></button></h${level}><div class="wp-block-accordion-panel">\n${childHtml(node)}\n</div></div>`;
      }

      case 'separator':
        return `<hr class="${classes('wp-block-separator', 'has-alpha-channel-opacity', align(node), className)}"/>`;

      case 'repeater':
      case 'collection':
        return '';

      case 'footnotes': {
        const notes = (node.notes as { id: string; inline: Span[] }[]) ?? [];
        return `<ol class="wp-block-footnotes">${notes
          .map(
            (note, index) =>
              `<li id="${escapeHtml(note.id)}">${inlineHtml(note.inline)} <a href="#${escapeHtml(note.id)}-link" aria-label="Jump to footnote reference ${index + 1}">↩︎</a></li>`,
          )
          .join('')}</ol>`;
      }

      default:
        return String(node.html ?? '');
    }
  }

  function visit(id: string, parentClientId: string | null) {
    const node = nodes[id];
    if (!node) return;
    const contractName =
      node.type === 'group' && typeof node.contract === 'string' && node.contract.trim()
        ? node.contract.trim()
        : '';
    const blockName = contractName
      ? `tailless/${contractName}`
      : node.type === 'gallery' && node.style?.layout === 'masonry'
        ? 'my-website/mega-gallery'
        : isHorizontalGroup(node)
          ? 'core/columns'
          : node.type === 'group' &&
              isHorizontalGroup(node.parent ? nodes[node.parent] : undefined)
            ? 'core/column'
            : (BLOCK_NAMES[node.type] ?? String(node.blockName ?? 'core/html'));
    blocks.push({
      name: blockName,
      clientId: node.id,
      parentClientId,
      attributes: {
        ...(node.style ?? {}),
        ...(contractName
          ? { contract: contractName, fields: node.fields ?? {} }
          : {}),
        ...(node.type === 'repeater'
          ? {
              view: node.view ?? 'list',
              fields: node.fields ?? [],
              items: node.items ?? [],
            }
          : {}),
        ...(node.type === 'collection'
          ? {
              kind: node.kind ?? 'post',
              limit: node.limit ?? 6,
              sort: node.sort ?? 'date_desc',
              view: node.view ?? 'list',
              ...(node.tags ? { tags: node.tags } : {}),
            }
          : {}),
        ...(node.type === 'code' && node.language
          ? { language: node.language }
          : {}),
        ...(node.type === 'accordion'
          ? { autoclose: Boolean(node.autoclose) }
          : {}),
      },
      renderedHtml: html(node),
    });
    if (node.type === 'accordionItem') {
      const panelClientId = `${node.id}__panel`;
      blocks.push({
        name: 'core/accordion-panel',
        clientId: panelClientId,
        parentClientId: node.id,
        attributes: {},
        renderedHtml: '',
      });
      for (const child of node.children ?? []) {
        visit(child, panelClientId);
      }
      return;
    }
    for (const child of node.children ?? []) {
      visit(child, node.id);
    }
  }

  for (const id of graph.doc.children) {
    visit(id, null);
  }

  return blocks;
}
