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
  megaGallery: 'my-website/mega-gallery',
  group: 'core/group',
  columns: 'core/columns',
  column: 'core/column',
  code: 'core/code',
  quote: 'core/quote',
  pullquote: 'core/pullquote',
  embed: 'core/embed',
  video: 'core/video',
  mediaText: 'core/media-text',
  separator: 'core/separator',
  footnotes: 'core/footnotes',
};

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
      (hasClassToken(node, 'is-layout-flex') ||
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

      case 'megaGallery': {
        const columns = Number(node.style?.columns ?? 3);
        return `<div class="${classes('wp-block-my-website-mega-gallery', align(node), className)}" data-columns="${columns}">\n${childHtml(node)}\n</div>`;
      }

      case 'group': {
        if (isHorizontalGroup(node)) {
          return `<div class="${classes('wp-block-columns', align(node), className, 'is-layout-flex')}">\n${childHtml(node)}\n</div>`;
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

      case 'mediaText': {
        const asset = assets[node.asset as string];
        const width = Number(node.style?.mediaWidth ?? 50);
        const rightClass =
          node.style?.mediaPosition === 'right' ? 'has-media-on-the-right' : '';
        const stackedClass =
          node.style?.isStackedOnMobile === false ? '' : 'is-stacked-on-mobile';
        const verticalAlign =
          node.style?.verticalAlignment === 'top'
            ? 'is-vertically-aligned-top'
            : node.style?.verticalAlignment === 'bottom'
              ? 'is-vertically-aligned-bottom'
              : '';
        const bgColor =
          typeof node.style?.backgroundColor === 'string' &&
          node.style.backgroundColor
            ? `;background-color:${escapeHtml(node.style.backgroundColor)}`
            : '';
        const media = asset
          ? `<figure class="wp-block-media-text__media">${renderImgTag(asset)}</figure>`
          : '';
        return `<div class="${classes(
          'wp-block-media-text',
          align(node),
          rightClass,
          stackedClass,
          verticalAlign,
          className,
        )}" style="grid-template-columns:${width}% auto${bgColor}">${media}<div class="wp-block-media-text__content">\n${childHtml(node)}\n</div></div>`;
      }

      case 'separator':
        return `<hr class="${classes('wp-block-separator', 'has-alpha-channel-opacity', align(node), className)}"/>`;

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
    const blockName =
      node.type === 'gallery' && node.style?.layout === 'masonry'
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
        ...(node.type === 'code' && node.language
          ? { language: node.language }
          : {}),
      },
      renderedHtml: html(node),
    });
    for (const child of node.children ?? []) {
      visit(child, node.id);
    }
  }

  for (const id of graph.doc.children) {
    visit(id, null);
  }

  return blocks;
}
