#!/usr/bin/env node
// Exports all published WordPress content and referenced media from the local CMS
// into `content/` as validated `content-graph/0.1` documents + `content/site-settings.json`.
import { spawnSync } from 'node:child_process';
import {
  copyFile,
  mkdir,
  readFile,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { JSDOM } = require('/Users/aslan/work/tailless/tail-editor/app/node_modules/jsdom');

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '..');
const outArgIdx = process.argv.indexOf('--out');
const cliOutDir = outArgIdx !== -1 ? process.argv[outArgIdx + 1] : undefined;
const uploadsRoot =
  process.env.WP_UPLOADS_DIR ||
  path.join(repoRoot, 'apps/cms/wp-content/uploads');
const contentRoot = path.resolve(
  cliOutDir || process.env.CONTENT_OUT_DIR || path.join(repoRoot, '../content'),
);
const mediaRoot = path.join(contentRoot, 'media');
const taillessBin =
  process.env.TAILLESS_CLI_BIN ||
  '/Users/aslan/work/tailless/tailless-core/target/debug/tailless-cli';

const graphqlEndpoint =
  process.env.WP_GRAPHQL_URL || 'http://127.0.0.1:8080/graphql';
const graphqlOrigin = new URL(graphqlEndpoint).origin;

const INTERNAL_HOSTS = new Set([
  'my-website.localhost',
  'www.my-website.localhost',
  'qa.my-website.localhost',
  'dev.my-website.localhost',
  'cms.my-website.localhost',
  'qa.cms.my-website.localhost',
  'dev.cms.my-website.localhost',
  '127.0.0.1:3000',
  '127.0.0.1:3001',
  '127.0.0.1:8080',
  '127.0.0.1:8081',
  'www.aslanfrench.work',
  'aslanfrench.work',
]);

const SCHEMA = 'content-graph/0.1';
const copiedMedia = new Map();
const missingMedia = new Set();
const routeBySlug = new Map([
  ['home', '/'],
  ['about', '/about'],
  ['now', '/now'],
  ['writing', '/writing'],
  ['side-projects', '/side-projects'],
]);

const MEDIA_FIELDS = `
  altText
  sourceUrl
  mimeType
  mediaDetails {
    width
    height
    sizes {
      name
      sourceUrl
      width
      height
      mimeType
      file
    }
  }
`;

async function gql(query, variables = {}) {
  const response = await fetch(graphqlEndpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) {
    throw new Error(`GraphQL HTTP ${response.status} from ${graphqlEndpoint}`);
  }
  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(
      `GraphQL error: ${payload.errors.map((e) => e.message).join('; ')}`,
    );
  }
  return payload.data;
}

async function fetchPaginated(buildQuery, key) {
  const all = [];
  let after = null;
  for (let page = 0; page < 50; page++) {
    const data = await gql(buildQuery(), { first: 100, after });
    const connection = data?.[key];
    const nodes = connection?.nodes ?? [];
    all.push(...nodes);
    if (
      !connection?.pageInfo?.hasNextPage ||
      !connection?.pageInfo?.endCursor
    ) {
      break;
    }
    after = connection.pageInfo.endCursor;
  }
  return all;
}

function getUploadRelPath(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  if (rawUrl.startsWith('media/')) return rawUrl.slice('media/'.length);
  if (rawUrl.startsWith('/media/')) return rawUrl.slice('/media/'.length);
  try {
    const parsed = new URL(rawUrl, 'http://cms.my-website.localhost');
    const marker = '/wp-content/uploads/';
    const idx = parsed.pathname.indexOf(marker);
    if (idx !== -1) {
      return decodeURIComponent(
        parsed.pathname.slice(idx + marker.length),
      ).replace(/^\/+/, '');
    }
  } catch {
    return null;
  }
  return null;
}

async function copyUpload(rawUrl) {
  const relPath = getUploadRelPath(rawUrl);
  if (!relPath) return rawUrl || '';
  const localSrc = path.join(uploadsRoot, relPath);
  const localDest = path.join(mediaRoot, relPath);
  const targetMediaSrc = `media/${relPath}`;

  if (copiedMedia.has(relPath)) {
    return targetMediaSrc;
  }

  try {
    const fileStat = await stat(localSrc);
    if (fileStat.isFile()) {
      await mkdir(path.dirname(localDest), { recursive: true });
      await copyFile(localSrc, localDest);
      copiedMedia.set(relPath, localDest);
      return targetMediaSrc;
    }
  } catch {
    // Fall through to HTTP fetch (used by cms_dev container volume).
  }

  try {
    const mediaResp = await fetch(`${graphqlOrigin}/wp-content/uploads/${relPath}`);
    if (mediaResp.ok) {
      const buf = Buffer.from(await mediaResp.arrayBuffer());
      await mkdir(path.dirname(localDest), { recursive: true });
      await writeFile(localDest, buf);
      copiedMedia.set(relPath, localDest);
      return targetMediaSrc;
    }
  } catch {
    // Ignore and mark missing below.
  }

  missingMedia.add(relPath);
  return targetMediaSrc;
}

async function copySrcSet(rawSrcSet) {
  if (!rawSrcSet || typeof rawSrcSet !== 'string') return [];
  const entries = [];
  for (const part of rawSrcSet.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const pieces = trimmed.split(/\s+/);
    const url = pieces[0];
    const descriptor = pieces.slice(1).join(' ');
    const src = await copyUpload(url);
    const widthMatch = descriptor.match(/^(\d+)w$/i);
    entries.push({
      src,
      ...(widthMatch ? { width: Number(widthMatch[1]) } : {}),
      ...(descriptor ? { descriptor } : {}),
    });
  }
  return entries;
}

function normalizeHref(rawHref) {
  if (!rawHref || typeof rawHref !== 'string') return '';
  if (
    rawHref.startsWith('#') ||
    rawHref.startsWith('mailto:') ||
    rawHref.startsWith('tel:')
  ) {
    return rawHref;
  }
  const uploadRel = getUploadRelPath(rawHref);
  if (uploadRel) {
    return `/${uploadRel.startsWith('media/') ? uploadRel : `media/${uploadRel}`}`;
  }
  try {
    const url = new URL(rawHref, 'http://my-website.localhost');
    const isRelative = !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rawHref);
    if (isRelative || INTERNAL_HOSTS.has(url.host.toLowerCase())) {
      const cleanPath = (url.pathname || '/').replace(/\/+$/, '') || '/';
      const trimmedSegment = cleanPath.replace(/^\/+/, '');
      if (trimmedSegment && !trimmedSegment.includes('/')) {
        const mapped = routeBySlug.get(trimmedSegment);
        if (mapped) {
          return `${mapped}${url.search}${url.hash}`;
        }
      }
      if (cleanPath === '/writing' || cleanPath.startsWith('/writing/')) {
        return `${cleanPath}${url.search}${url.hash}`;
      }
      if (cleanPath.startsWith('/case-studies/')) {
        return `${cleanPath}${url.search}${url.hash}`;
      }
      return `${cleanPath}${url.search}${url.hash}`;
    }
  } catch {
    return rawHref;
  }
  return rawHref;
}

async function normalizeRichHtmlUrls(html) {
  if (!html) return '';
  const dom = new JSDOM(`<body>${html}</body>`);
  const { document } = dom.window;
  for (const el of document.querySelectorAll('a[href]')) {
    const href = el.getAttribute('href');
    if (href) {
      if (getUploadRelPath(href)) {
        const localSrc = await copyUpload(href);
        el.setAttribute('href', `/${localSrc}`);
      } else {
        el.setAttribute('href', normalizeHref(href));
      }
    }
  }
  for (const el of document.querySelectorAll('img[src]')) {
    const src = el.getAttribute('src');
    if (src && getUploadRelPath(src)) {
      const localSrc = await copyUpload(src);
      el.setAttribute('src', `/${localSrc}`);
    }
    const srcset = el.getAttribute('srcset');
    if (srcset) {
      const converted = await copySrcSet(srcset);
      if (converted.length) {
        el.setAttribute(
          'srcset',
          converted
            .map((e) => `/${e.src}${e.descriptor ? ` ${e.descriptor}` : ''}`)
            .join(', '),
        );
      }
    }
  }
  return document.body.innerHTML;
}

const isLegacyBakedHalftone = (value) =>
  /-halftone-\d+w(?:-[a-f0-9]+)?\./i.test(value ?? '');

async function exportMediaItem(
  mediaNode,
  registerAsset,
  preferredPrefix = 'media',
) {
  if (!mediaNode?.sourceUrl) return null;
  const src = await copyUpload(mediaNode.sourceUrl);
  const sizes = [];
  for (const size of mediaNode.mediaDetails?.sizes ?? []) {
    if (
      !size?.sourceUrl ||
      size.name?.startsWith('case-study-halftone-') ||
      isLegacyBakedHalftone(size.sourceUrl)
    ) {
      continue;
    }
    const sizeSrc = await copyUpload(size.sourceUrl);
    sizes.push({
      name: size.name || undefined,
      src: sizeSrc,
      width: size.width ? Number(size.width) : undefined,
      height: size.height ? Number(size.height) : undefined,
      mimeType: size.mimeType || undefined,
    });
  }
  const asset = {
    src,
    alt: mediaNode.altText ?? '',
    ...(mediaNode.mimeType ? { mimeType: mediaNode.mimeType } : {}),
    ...(mediaNode.mediaDetails?.width
      ? { width: Number(mediaNode.mediaDetails.width) }
      : {}),
    ...(mediaNode.mediaDetails?.height
      ? { height: Number(mediaNode.mediaDetails.height) }
      : {}),
    ...(sizes.length ? { sizes } : {}),
  };
  return registerAsset(preferredPrefix, asset);
}

function classListFrom(el) {
  return (el?.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
}

function stripWpBlockClasses(classes, ownBlockPrefix) {
  const drop = new Set([
    ownBlockPrefix,
    `${ownBlockPrefix}__inner-container`,
    'is-layout-flow',
    'is-layout-constrained',
    'wp-block-group-is-layout-flow',
    'wp-block-group-is-layout-constrained',
    'wp-block-columns-is-layout-flex',
    'wp-block-column-is-layout-flow',
    'wp-block-quote-is-layout-flow',
    'wp-block-gallery-is-layout-flex',
    'has-alpha-channel-opacity',
  ]);
  return classes.filter(
    (cls) =>
      cls &&
      !drop.has(cls) &&
      !cls.startsWith('wp-container-') &&
      !/^wp-block-gallery-\d+$/.test(cls),
  );
}

function parsePixelWidth(value) {
  if (!value) return null;
  const match = String(value).match(
    /(?:^|;|\s)width\s*:\s*([0-9]+(?:\.[0-9]+)?px)/i,
  );
  if (match) return match[1];
  if (/^\d+$/.test(String(value).trim())) return `${value.trim()}px`;
  return null;
}

function makeDocContext(docSlug) {
  const nodes = {};
  const assets = {};
  const takenIds = new Set();
  const assetByKey = new Map();
  let assetCounter = 0;

  function allocNodeId(type, seedText = '') {
    const prefix = type === 'paragraph' ? 'p' : type;
    const words = String(seedText)
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 4)
      .join('-')
      .replace(/_/g, '-')
      .slice(0, 40);
    const base = `${prefix}-${words || 'item'}`;
    let id = base;
    for (let n = 2; takenIds.has(id); n++) {
      id = `${base}-${n}`;
    }
    takenIds.add(id);
    return id;
  }

  function registerAsset(prefix, assetData) {
    const cleanKey = `${assetData.src}::${assetData.alt ?? ''}::${assetData.wpAttachmentId ?? ''}`;
    if (assetByKey.has(cleanKey)) {
      const existingId = assetByKey.get(cleanKey);
      // Merge extra metadata if newly discovered (e.g. sizes or fullSrc)
      const existing = assets[existingId];
      if (assetData.sizes?.length && !existing.sizes?.length) {
        existing.sizes = assetData.sizes;
      }
      if (assetData.fullSrc && !existing.fullSrc) {
        existing.fullSrc = assetData.fullSrc;
      }
      if (assetData.width && !existing.width) existing.width = assetData.width;
      if (assetData.height && !existing.height)
        existing.height = assetData.height;
      return existingId;
    }
    assetCounter += 1;
    const baseName = path
      .basename(assetData.src, path.extname(assetData.src))
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 28);
    let id = `${prefix}-${assetCounter}-${baseName || 'asset'}`;
    while (assets[id]) {
      assetCounter += 1;
      id = `${prefix}-${assetCounter}-${baseName || 'asset'}`;
    }
    assets[id] = { id, ...assetData };
    assetByKey.set(cleanKey, id);
    return id;
  }

  async function extractInlineSpans(rootNode) {
    const spans = [];

    function pushText(text, state) {
      if (!text) return;
      const marks = state.marks.length ? [...state.marks] : undefined;
      const href = state.href;
      const prev = spans[spans.length - 1];
      if (
        prev &&
        !prev.type &&
        JSON.stringify(prev.marks ?? []) === JSON.stringify(marks ?? []) &&
        (prev.href ?? '') === (href ?? '')
      ) {
        prev.text += text;
        return;
      }
      const span = { text };
      if (marks) span.marks = marks;
      if (href) span.href = href;
      spans.push(span);
    }

    async function walk(node, state) {
      if (node.nodeType === 3) {
        pushText(node.textContent ?? '', state);
        return;
      }
      if (node.nodeType !== 1) return;
      const tag = node.tagName.toLowerCase();

      if (tag === 'br') {
        pushText('\n', state);
        return;
      }

      if (tag === 'img') {
        const rawSrc = node.getAttribute('src') ?? '';
        const src = await copyUpload(rawSrc);
        const w = Number(node.getAttribute('width')) || undefined;
        const h = Number(node.getAttribute('height')) || undefined;
        const assetId = registerAsset('inline-img', {
          src,
          alt: node.getAttribute('alt') ?? '',
          ...(w ? { width: w } : {}),
          ...(h ? { height: h } : {}),
        });
        spans.push({ type: 'inlineImage', asset: assetId });
        return;
      }

      if (tag === 'sup') {
        const dataFn = node.getAttribute('data-fn');
        const link = node.querySelector('a[id$="-link"], a[href^="#"]');
        if (dataFn || (link && link.getAttribute('href')?.startsWith('#'))) {
          const noteId = dataFn || link.getAttribute('href').replace(/^#/, '');
          const label = (link?.textContent ?? node.textContent ?? '').trim();
          spans.push({ type: 'footnoteRef', note: noteId, label });
          return;
        }
      }

      const nextMarks = [...state.marks];
      let nextHref = state.href;

      if (tag === 'strong' || tag === 'b') {
        if (!nextMarks.includes('strong')) nextMarks.push('strong');
      } else if (tag === 'em' || tag === 'i') {
        if (!nextMarks.includes('em')) nextMarks.push('em');
      } else if (tag === 'code') {
        if (!nextMarks.includes('code')) nextMarks.push('code');
      } else if (tag === 's' || tag === 'del' || tag === 'strike') {
        if (!nextMarks.includes('s')) nextMarks.push('s');
      } else if (tag === 'kbd') {
        if (!nextMarks.includes('kbd')) nextMarks.push('kbd');
      } else if (tag === 'sup') {
        if (!nextMarks.includes('sup')) nextMarks.push('sup');
      } else if (tag === 'sub') {
        if (!nextMarks.includes('sub')) nextMarks.push('sub');
      } else if (tag === 'u') {
        if (!nextMarks.includes('u')) nextMarks.push('u');
      } else if (tag === 'mark') {
        const cls = classListFrom(node).find((c) => c !== 'has-inline-color');
        const mark = cls ? `highlight:${cls}` : 'highlight:default';
        if (!nextMarks.includes(mark)) nextMarks.push(mark);
      } else if (tag === 'a') {
        const href = node.getAttribute('href');
        if (href) {
          if (getUploadRelPath(href)) {
            const local = await copyUpload(href);
            nextHref = `/${local}`;
          } else {
            nextHref = normalizeHref(href);
          }
        }
      }

      for (const child of node.childNodes) {
        await walk(child, { marks: nextMarks, href: nextHref });
      }
    }

    for (const child of rootNode.childNodes) {
      await walk(child, { marks: [], href: undefined });
    }
    return spans;
  }

  async function extractImageAsset(figureOrImg, linkHrefRaw) {
    const img =
      figureOrImg?.tagName?.toLowerCase() === 'img'
        ? figureOrImg
        : figureOrImg?.querySelector('img');
    if (!img) return null;

    const rawSrc = img.getAttribute('src') ?? '';
    const src = await copyUpload(rawSrc);
    const srcsetEntries = await copySrcSet(img.getAttribute('srcset'));
    const wpClass = classListFrom(img).find((c) => /^wp-image-\d+$/.test(c));
    const wpAttachmentId = wpClass
      ? Number(wpClass.slice('wp-image-'.length))
      : undefined;
    const width = Number(img.getAttribute('width')) || undefined;
    const height = Number(img.getAttribute('height')) || undefined;

    let fullSrc;
    if (linkHrefRaw && getUploadRelPath(linkHrefRaw)) {
      const copiedFull = await copyUpload(linkHrefRaw);
      if (copiedFull !== src) {
        fullSrc = copiedFull;
      }
    }

    return registerAsset('img', {
      src,
      alt: img.getAttribute('alt') ?? '',
      ...(width ? { width } : {}),
      ...(height ? { height } : {}),
      ...(wpAttachmentId ? { wpAttachmentId } : {}),
      ...(fullSrc ? { fullSrc } : {}),
      ...(srcsetEntries.length ? { srcset: srcsetEntries } : {}),
    });
  }

  async function convertEditorBlocks(editorBlocks) {
    if (!editorBlocks?.length) return [];

    // Group flat blocks by parentClientId
    const byParent = new Map();
    for (const block of editorBlocks) {
      const key = block.parentClientId || '__ROOT__';
      if (!byParent.has(key)) byParent.set(key, []);
      byParent.get(key).push(block);
    }

    async function convertBlock(block, parentId) {
      const rawHtml = block.renderedHtml ?? '';
      const dom = new JSDOM(`<body>${rawHtml}</body>`);
      const body = dom.window.document.body;
      const wpChildren = byParent.get(block.clientId) ?? [];

      switch (block.name) {
        case 'core/paragraph': {
          const p = body.querySelector('p') ?? body;
          const inline = await extractInlineSpans(p);
          const classes = stripWpBlockClasses(
            classListFrom(body.querySelector('p')),
            'wp-block-paragraph',
          );
          const id = allocNodeId(
            'paragraph',
            inline.map((s) => s.text || s.label || '').join(''),
          );
          const node = {
            id,
            type: 'paragraph',
            inline,
            ...(classes.length
              ? { style: { className: classes.join(' ') } }
              : {}),
            ...(parentId ? { parent: parentId } : {}),
          };
          nodes[id] = node;
          return id;
        }

        case 'core/heading': {
          const h = body.querySelector('h1,h2,h3,h4,h5,h6');
          const level = h ? Number(h.tagName.slice(1)) : 2;
          const inline = await extractInlineSpans(h ?? body);
          const classes = stripWpBlockClasses(
            classListFrom(h),
            'wp-block-heading',
          );
          const anchor = h?.getAttribute('id') || undefined;
          const id = allocNodeId(
            'heading',
            inline.map((s) => s.text || '').join(''),
          );
          const style = {
            ...(classes.length ? { className: classes.join(' ') } : {}),
          };
          const node = {
            id,
            type: 'heading',
            level,
            inline,
            ...(anchor ? { anchor } : {}),
            ...(Object.keys(style).length ? { style } : {}),
            ...(parentId ? { parent: parentId } : {}),
          };
          nodes[id] = node;
          return id;
        }

        case 'core/list': {
          const listEl = body.querySelector('ul, ol');
          const ordered = listEl?.tagName?.toLowerCase() === 'ol';
          const classes = stripWpBlockClasses(
            classListFrom(listEl),
            'wp-block-list',
          );
          const id = allocNodeId('list', ordered ? 'ordered' : 'bullet');
          const children = [];
          nodes[id] = {
            id,
            type: 'list',
            ordered,
            ...(classes.length
              ? { style: { className: classes.join(' ') } }
              : {}),
            ...(parentId ? { parent: parentId } : {}),
            children,
          };
          if (wpChildren.length) {
            for (const childBlock of wpChildren) {
              const cid = await convertBlock(childBlock, id);
              if (cid) children.push(cid);
            }
          } else if (listEl) {
            for (const li of listEl.children) {
              if (li.tagName?.toLowerCase() === 'li') {
                const cid = await convertListItemElement(li, id);
                children.push(cid);
              }
            }
          }
          return id;
        }

        case 'core/list-item': {
          const li = body.querySelector('li') ?? body;
          // Separate nested <ul>/<ol> inside li so inline doesn't duplicate nested lists
          const nestedLists = [];
          const inlineContainer = dom.window.document.createElement('div');
          for (const ch of li.childNodes) {
            if (
              ch.nodeType === 1 &&
              (ch.tagName.toLowerCase() === 'ul' ||
                ch.tagName.toLowerCase() === 'ol')
            ) {
              nestedLists.push(ch);
            } else {
              inlineContainer.appendChild(ch.cloneNode(true));
            }
          }
          const inline = await extractInlineSpans(inlineContainer);
          const id = allocNodeId(
            'listItem',
            inline.map((s) => s.text || '').join(''),
          );
          const children = [];
          nodes[id] = {
            id,
            type: 'listItem',
            inline,
            ...(parentId ? { parent: parentId } : {}),
          };
          if (wpChildren.length) {
            for (const childBlock of wpChildren) {
              const cid = await convertBlock(childBlock, id);
              if (cid) children.push(cid);
            }
          }
          if (children.length) {
            nodes[id].children = children;
          }
          return id;
        }

        case 'core/image': {
          const figure = body.querySelector('figure') ?? body;
          const img = figure.querySelector('img');
          const link = figure.querySelector('a[href]');
          const linkHrefRaw = link?.getAttribute('href') ?? '';
          const linkIsMedia = Boolean(getUploadRelPath(linkHrefRaw));
          const assetId = await extractImageAsset(figure, linkHrefRaw);
          if (!assetId) {
            // Unexpected HTML fallback
            const id = allocNodeId('raw', 'image');
            nodes[id] = {
              id,
              type: 'raw',
              html: await normalizeRichHtmlUrls(rawHtml),
              ...(parentId ? { parent: parentId } : {}),
            };
            return id;
          }
          const captionEl = figure.querySelector('figcaption');
          const caption = captionEl
            ? await extractInlineSpans(captionEl)
            : undefined;
          const figClasses = stripWpBlockClasses(
            classListFrom(body.querySelector('figure')),
            'wp-block-image',
          );
          const style = {};
          const alignCls = figClasses.find((c) => c.startsWith('align'));
          if (alignCls) style.align = alignCls.replace(/^align/, '');
          const extraClasses = figClasses.filter(
            (c) => !c.startsWith('align') && !c.startsWith('size-'),
          );
          const widthPx =
            parsePixelWidth(figure.getAttribute?.('style')) ||
            parsePixelWidth(img?.getAttribute('style'));
          if (widthPx) style.width = widthPx;
          if (extraClasses.length) style.className = extraClasses.join(' ');
          const externalHref =
            linkHrefRaw && !linkIsMedia
              ? normalizeHref(linkHrefRaw)
              : undefined;
          const id = allocNodeId(
            'image',
            assets[assetId]?.alt || path.basename(assets[assetId].src),
          );
          nodes[id] = {
            id,
            type: 'image',
            asset: assetId,
            ...(caption?.length ? { caption } : {}),
            ...(externalHref ? { href: externalHref } : {}),
            ...(Object.keys(style).length ? { style } : {}),
            ...(parentId ? { parent: parentId } : {}),
          };
          return id;
        }

        case 'core/video': {
          const figure = body.querySelector('figure') ?? body;
          const video = figure.querySelector('video');
          const captionEl = figure.querySelector('figcaption');
          const caption = captionEl
            ? await extractInlineSpans(captionEl)
            : undefined;
          const rawSrc =
            video?.getAttribute('src') ??
            video?.querySelector('source')?.getAttribute('src') ??
            '';
          const src = await copyUpload(rawSrc);
          const poster = video?.getAttribute('poster')
            ? await copyUpload(video.getAttribute('poster'))
            : undefined;
          const width = Number(video?.getAttribute('width')) || undefined;
          const height = Number(video?.getAttribute('height')) || undefined;
          const assetId = registerAsset('video', {
            src,
            alt: '',
            mimeType: 'video/mp4',
            ...(width ? { width } : {}),
            ...(height ? { height } : {}),
          });
          const figClasses = stripWpBlockClasses(
            classListFrom(body.querySelector('figure')),
            'wp-block-video',
          );
          const style = {};
          const alignCls = figClasses.find((c) => c.startsWith('align'));
          if (alignCls) style.align = alignCls.replace(/^align/, '');
          const id = allocNodeId('video', path.basename(src));
          nodes[id] = {
            id,
            type: 'video',
            asset: assetId,
            ...(poster ? { poster } : {}),
            ...(caption?.length ? { caption } : {}),
            ...(Object.keys(style).length ? { style } : {}),
            ...(parentId ? { parent: parentId } : {}),
          };
          return id;
        }

        case 'core/code': {
          const pre = body.querySelector('pre');
          const codeEl = body.querySelector('code');
          const preClasses = stripWpBlockClasses(
            classListFrom(pre),
            'wp-block-code',
          );
          const langClass = preClasses.find((c) => c.startsWith('language-'));
          const language = langClass
            ? langClass.slice('language-'.length)
            : undefined;
          const text = codeEl
            ? (codeEl.textContent ?? '')
            : (pre?.textContent ?? '');
          const id = allocNodeId('code', text.slice(0, 32));
          nodes[id] = {
            id,
            type: 'code',
            text,
            ...(language ? { language } : {}),
            ...(parentId ? { parent: parentId } : {}),
          };
          return id;
        }

        case 'core/quote': {
          const bq = body.querySelector('blockquote');
          const classes = stripWpBlockClasses(
            classListFrom(bq),
            'wp-block-quote',
          );
          const alignCls = classes.find((c) => c.startsWith('align'));
          const extraClasses = classes.filter((c) => !c.startsWith('align'));
          const style = {
            ...(alignCls ? { align: alignCls.replace(/^align/, '') } : {}),
            ...(extraClasses.length
              ? { className: extraClasses.join(' ') }
              : {}),
          };
          const citeEl = bq?.querySelector(':scope > cite');
          const citation = citeEl
            ? await extractInlineSpans(citeEl)
            : undefined;
          const id = allocNodeId(
            'quote',
            bq?.textContent?.slice(0, 32) || 'quote',
          );
          const children = [];
          nodes[id] = {
            id,
            type: 'quote',
            ...(citation?.length ? { citation } : {}),
            ...(Object.keys(style).length ? { style } : {}),
            ...(parentId ? { parent: parentId } : {}),
            children,
          };
          if (wpChildren.length) {
            for (const childBlock of wpChildren) {
              const cid = await convertBlock(childBlock, id);
              if (cid) children.push(cid);
            }
          } else if (bq) {
            for (const p of bq.querySelectorAll(':scope > p')) {
              const inline = await extractInlineSpans(p);
              const pid = allocNodeId('paragraph', p.textContent?.slice(0, 24));
              nodes[pid] = { id: pid, type: 'paragraph', inline, parent: id };
              children.push(pid);
            }
          }
          return id;
        }

        case 'core/pullquote': {
          const figure = body.querySelector('figure');
          const p =
            figure?.querySelector('blockquote p') ??
            figure?.querySelector('p') ??
            body;
          const cite = figure?.querySelector('cite');
          const inline = await extractInlineSpans(p);
          const citation = cite ? await extractInlineSpans(cite) : undefined;
          const classes = stripWpBlockClasses(
            classListFrom(figure),
            'wp-block-pullquote',
          );
          const alignCls = classes.find((c) => c.startsWith('align'));
          const style = {
            ...(alignCls ? { align: alignCls.replace(/^align/, '') } : {}),
          };
          const id = allocNodeId(
            'pullquote',
            inline.map((s) => s.text || '').join(''),
          );
          nodes[id] = {
            id,
            type: 'pullquote',
            inline,
            ...(citation?.length ? { citation } : {}),
            ...(Object.keys(style).length ? { style } : {}),
            ...(parentId ? { parent: parentId } : {}),
          };
          return id;
        }

        case 'core/separator': {
          const hr = body.querySelector('hr');
          const classes = stripWpBlockClasses(
            classListFrom(hr),
            'wp-block-separator',
          );
          const id = allocNodeId('separator', 'hr');
          nodes[id] = {
            id,
            type: 'separator',
            ...(classes.length
              ? { style: { className: classes.join(' ') } }
              : {}),
            ...(parentId ? { parent: parentId } : {}),
          };
          return id;
        }

        case 'core/embed': {
          const figure = body.querySelector('figure');
          const wrapper = figure?.querySelector('.wp-block-embed__wrapper');
          const iframe = wrapper?.querySelector('iframe');
          const url =
            iframe?.getAttribute('src')?.trim() ||
            wrapper?.textContent?.trim() ||
            '';
          const classes = stripWpBlockClasses(
            classListFrom(figure),
            'wp-block-embed',
          );
          const providerCls = classes.find((c) => c.startsWith('is-provider-'));
          const provider = providerCls
            ? providerCls.slice('is-provider-'.length)
            : undefined;
          const alignCls = classes.find((c) => c.startsWith('align'));
          const extraClasses = classes.filter(
            (c) => !c.startsWith('align') && !c.startsWith('is-provider-'),
          );
          const captionEl = figure?.querySelector('figcaption');
          const caption = captionEl
            ? await extractInlineSpans(captionEl)
            : undefined;
          const style = {
            ...(alignCls ? { align: alignCls.replace(/^align/, '') } : {}),
            ...(extraClasses.length
              ? { className: extraClasses.join(' ') }
              : {}),
          };
          const id = allocNodeId('embed', provider || 'embed');
          nodes[id] = {
            id,
            type: 'embed',
            url,
            ...(provider ? { provider } : {}),
            ...(caption?.length ? { caption } : {}),
            ...(Object.keys(style).length ? { style } : {}),
            ...(parentId ? { parent: parentId } : {}),
          };
          return id;
        }

        case 'core/gallery': {
          const figure = body.querySelector('figure');
          const classes = stripWpBlockClasses(
            classListFrom(figure),
            'wp-block-gallery',
          );
          const alignCls = classes.find((c) => c.startsWith('align'));
          const colsCls = classes.find((c) => /^columns-\d+$/.test(c));
          const style = {
            ...(alignCls ? { align: alignCls.replace(/^align/, '') } : {}),
            layout: 'grid',
            ...(colsCls ? { columns: Number(colsCls.split('-')[1]) } : {}),
            ...(classes.includes('is-cropped') ? { isCropped: true } : {}),
          };
          const captionEl = figure?.querySelector(
            'figcaption.blocks-gallery-caption',
          );
          const caption = captionEl
            ? await extractInlineSpans(captionEl)
            : undefined;
          const id = allocNodeId('gallery', 'gallery');
          const children = [];
          nodes[id] = {
            id,
            type: 'gallery',
            ...(caption?.length ? { caption } : {}),
            style,
            ...(parentId ? { parent: parentId } : {}),
            children,
          };
          for (const childBlock of wpChildren) {
            const cid = await convertBlock(childBlock, id);
            if (cid) children.push(cid);
          }
          return id;
        }

        case 'my-website/mega-gallery': {
          const div = body.querySelector('div');
          const classes = stripWpBlockClasses(
            classListFrom(div),
            'wp-block-my-website-mega-gallery',
          );
          const alignCls = classes.find((c) => c.startsWith('align'));
          const colsAttr = div?.getAttribute('data-columns');
          const style = {
            ...(alignCls ? { align: alignCls.replace(/^align/, '') } : {}),
            layout: 'masonry',
            columns: colsAttr ? Number(colsAttr) : 3,
          };
          const id = allocNodeId('gallery', 'gallery');
          const children = [];
          nodes[id] = {
            id,
            type: 'gallery',
            style,
            ...(parentId ? { parent: parentId } : {}),
            children,
          };
          for (const childBlock of wpChildren) {
            const cid = await convertBlock(childBlock, id);
            if (cid) children.push(cid);
          }
          return id;
        }

        case 'core/group': {
          const div = body.querySelector('div');
          const classes = stripWpBlockClasses(
            classListFrom(div),
            'wp-block-group',
          );
          const alignCls = classes.find((c) => c.startsWith('align'));
          const extraClasses = classes.filter((c) => !c.startsWith('align'));
          const style = {
            ...(alignCls ? { align: alignCls.replace(/^align/, '') } : {}),
            ...(extraClasses.length
              ? { className: extraClasses.join(' ') }
              : {}),
          };
          const id = allocNodeId(
            'group',
            extraClasses[0]?.replace(/^is-style-/, '') || 'group',
          );
          const children = [];
          nodes[id] = {
            id,
            type: 'group',
            ...(Object.keys(style).length ? { style } : {}),
            ...(parentId ? { parent: parentId } : {}),
            children,
          };
          for (const childBlock of wpChildren) {
            const cid = await convertBlock(childBlock, id);
            if (cid) children.push(cid);
          }
          return id;
        }

        case 'core/columns': {
          const div = body.querySelector('div');
          const classes = stripWpBlockClasses(
            classListFrom(div),
            'wp-block-columns',
          );
          const alignCls = classes.find((c) => c.startsWith('align'));
          const extraClasses = classes.filter((c) => !c.startsWith('align'));
          const style = {
            ...(alignCls ? { align: alignCls.replace(/^align/, '') } : {}),
            ...(extraClasses.length
              ? { className: extraClasses.join(' ') }
              : {}),
          };
          const id = allocNodeId('group', 'columns');
          const children = [];
          nodes[id] = {
            id,
            type: 'group',
            ...(Object.keys(style).length ? { style } : {}),
            ...(parentId ? { parent: parentId } : {}),
            children,
          };
          for (const childBlock of wpChildren) {
            const cid = await convertBlock(childBlock, id);
            if (cid) children.push(cid);
          }
          return id;
        }

        case 'core/column': {
          const div = body.querySelector('div');
          const classes = stripWpBlockClasses(
            classListFrom(div),
            'wp-block-column',
          );
          const flexBasis = div
            ?.getAttribute('style')
            ?.match(/flex-basis\s*:\s*([^;]+)/i)?.[1]
            ?.trim();
          const style = {
            ...(flexBasis ? { width: flexBasis } : {}),
            ...(classes.length ? { className: classes.join(' ') } : {}),
          };
          const id = allocNodeId('group', 'col');
          const children = [];
          nodes[id] = {
            id,
            type: 'group',
            ...(Object.keys(style).length ? { style } : {}),
            ...(parentId ? { parent: parentId } : {}),
            children,
          };
          for (const childBlock of wpChildren) {
            const cid = await convertBlock(childBlock, id);
            if (cid) children.push(cid);
          }
          return id;
        }

        case 'core/media-text': {
          const div = body.querySelector('div');
          const classes = stripWpBlockClasses(
            classListFrom(div),
            'wp-block-media-text',
          );
          const alignCls = classes.find((c) => c.startsWith('align'));
          const mediaFig = div?.querySelector(
            'figure.wp-block-media-text__media',
          );
          const assetId = mediaFig
            ? await extractImageAsset(mediaFig, '')
            : null;
          const mediaPosition = classes.includes('has-media-on-the-right')
            ? 'right'
            : 'left';
          const isStackedOnMobile = classes.includes('is-stacked-on-mobile');
          const verticalAlignment = classes.includes(
            'is-vertically-aligned-top',
          )
            ? 'top'
            : classes.includes('is-vertically-aligned-bottom')
              ? 'bottom'
              : undefined;
          const gtcMatch = div
            ?.getAttribute('style')
            ?.match(/grid-template-columns\s*:\s*([^;]+)/i)?.[1];
          const mediaWidth = gtcMatch?.match(/^([0-9]+(?:\.[0-9]+)?)%/)?.[1]
            ? Number(gtcMatch.match(/^([0-9]+(?:\.[0-9]+)?)%/)[1])
            : undefined;
          const bgMatch = div
            ?.getAttribute('style')
            ?.match(/background-color\s*:\s*([^;]+)/i)?.[1]
            ?.trim();
          const style = {
            ...(alignCls ? { align: alignCls.replace(/^align/, '') } : {}),
            layout: 'horizontal',
            treatment: 'media-text',
            mediaPosition,
            ...(verticalAlignment ? { verticalAlignment } : {}),
            ...(isStackedOnMobile ? { isStackedOnMobile: true } : {}),
            ...(bgMatch ? { backgroundColor: bgMatch } : {}),
          };
          const id = allocNodeId('group', 'media-text');
          const mediaColId = allocNodeId('group', 'media');
          const contentColId = allocNodeId('group', 'content');
          const mediaColChildren = [];
          const contentColChildren = [];
          nodes[id] = {
            id,
            type: 'group',
            style,
            ...(parentId ? { parent: parentId } : {}),
            children: [mediaColId, contentColId],
          };
          nodes[mediaColId] = {
            id: mediaColId,
            type: 'group',
            ...(mediaWidth ? { style: { width: `${mediaWidth}%` } } : {}),
            parent: id,
            children: mediaColChildren,
          };
          if (assetId) {
            const imgId = allocNodeId('image', 'media');
            nodes[imgId] = {
              id: imgId,
              type: 'image',
              asset: assetId,
              parent: mediaColId,
            };
            mediaColChildren.push(imgId);
          }
          nodes[contentColId] = {
            id: contentColId,
            type: 'group',
            parent: id,
            children: contentColChildren,
          };
          for (const childBlock of wpChildren) {
            const cid = await convertBlock(childBlock, contentColId);
            if (cid) contentColChildren.push(cid);
          }
          return id;
        }

        case 'core/table': {
          const figure = body.querySelector('figure');
          const table = figure?.querySelector('table') ?? body.querySelector('table');
          const classes = stripWpBlockClasses(
            classListFrom(figure),
            'wp-block-table',
          );
          const alignCls = classes.find((c) => c.startsWith('align'));
          const tableClasses = classListFrom(table);
          const extraClasses = classes.filter((c) => !c.startsWith('align'));
          const parseSection = async (sel) => {
            const rows = [];
            for (const tr of table?.querySelectorAll(`:scope > ${sel} > tr`) ?? []) {
              const cells = [];
              for (const cellEl of tr.querySelectorAll(':scope > th, :scope > td')) {
                const tag = cellEl.tagName.toLowerCase();
                const cellAlignCls = classListFrom(cellEl).find((c) =>
                  c.startsWith('has-text-align-'),
                );
                const cellAlign =
                  cellEl.getAttribute('data-align') ||
                  cellAlignCls?.replace(/^has-text-align-/, '');
                const inline = await extractInlineSpans(cellEl);
                cells.push({
                  inline,
                  ...(tag === 'th' ? { tag: 'th' } : {}),
                  ...(cellAlign ? { align: cellAlign } : {}),
                });
              }
              rows.push({ cells });
            }
            return rows;
          };
          const head = await parseSection('thead');
          const parsedBody = await parseSection('tbody');
          const foot = await parseSection('tfoot');
          const figcap = figure?.querySelector(':scope > figcaption');
          const caption = figcap ? await extractInlineSpans(figcap) : undefined;
          const style = {
            ...(alignCls ? { align: alignCls.replace(/^align/, '') } : {}),
            ...(tableClasses.includes('has-fixed-layout')
              ? { fixedLayout: true }
              : {}),
            ...(extraClasses.includes('is-style-stripes')
              ? { stripes: true }
              : {}),
            ...(extraClasses.filter((c) => c !== 'is-style-stripes').length
              ? {
                  className: extraClasses
                    .filter((c) => c !== 'is-style-stripes')
                    .join(' '),
                }
              : {}),
          };
          const id = allocNodeId('table', 'table');
          nodes[id] = {
            id,
            type: 'table',
            ...(head.length ? { head } : {}),
            body: parsedBody,
            ...(foot.length ? { foot } : {}),
            ...(caption?.length ? { caption } : {}),
            ...(Object.keys(style).length ? { style } : {}),
            ...(parentId ? { parent: parentId } : {}),
          };
          return id;
        }

        case 'core/audio': {
          const figure = body.querySelector('figure');
          const audioEl =
            figure?.querySelector('audio') ?? body.querySelector('audio');
          const rawSrc =
            audioEl?.getAttribute('src') ??
            audioEl?.querySelector('source')?.getAttribute('src') ??
            '';
          const src = await copyUpload(rawSrc);
          const assetId = src
            ? registerAsset('audio', { src, alt: '', kind: 'audio' })
            : null;
          const classes = stripWpBlockClasses(
            classListFrom(figure),
            'wp-block-audio',
          );
          const alignCls = classes.find((c) => c.startsWith('align'));
          const extraClasses = classes.filter((c) => !c.startsWith('align'));
          const figcap = figure?.querySelector(':scope > figcaption');
          const caption = figcap ? await extractInlineSpans(figcap) : undefined;
          const preload = audioEl?.getAttribute('preload');
          const style = {
            ...(alignCls ? { align: alignCls.replace(/^align/, '') } : {}),
            ...(preload ? { preload } : {}),
            ...(audioEl?.hasAttribute('loop') ? { loop: true } : {}),
            ...(audioEl?.hasAttribute('muted') ? { muted: true } : {}),
            ...(extraClasses.length ? { className: extraClasses.join(' ') } : {}),
          };
          const id = allocNodeId('audio', 'audio');
          nodes[id] = {
            id,
            type: 'audio',
            ...(assetId ? { asset: assetId } : {}),
            ...(caption?.length ? { caption } : {}),
            ...(Object.keys(style).length ? { style } : {}),
            ...(parentId ? { parent: parentId } : {}),
          };
          return id;
        }

        case 'core/file': {
          const div = body.querySelector('div');
          const anchors = [...(div ?? body).querySelectorAll('a')];
          const primary =
            anchors.find((a) => !a.classList.contains('wp-block-file__button')) ??
            anchors[0];
          const button = anchors.find((a) =>
            a.classList.contains('wp-block-file__button'),
          );
          const rawHref = primary?.getAttribute('href') ?? button?.getAttribute('href') ?? '';
          const src = rawHref ? await copyUpload(rawHref) : '';
          const assetId = src
            ? registerAsset('file', { src, alt: '', kind: 'file' })
            : null;
          const inline = primary ? await extractInlineSpans(primary) : [];
          const classes = stripWpBlockClasses(
            classListFrom(div),
            'wp-block-file',
          );
          const alignCls = classes.find((c) => c.startsWith('align'));
          const extraClasses = classes.filter((c) => !c.startsWith('align'));
          const style = {
            ...(alignCls ? { align: alignCls.replace(/^align/, '') } : {}),
            ...(extraClasses.length ? { className: extraClasses.join(' ') } : {}),
          };
          const buttonLabel = button?.textContent?.trim();
          const openInNewTab = primary?.getAttribute('target') === '_blank';
          const id = allocNodeId(
            'file',
            inline.map((s) => s.text || '').join('') || 'file',
          );
          nodes[id] = {
            id,
            type: 'file',
            ...(assetId ? { asset: assetId } : {}),
            ...(inline.length ? { inline } : {}),
            ...(button ? { buttonLabel: buttonLabel || 'Download' } : { showDownloadButton: false }),
            ...(openInNewTab ? { openInNewTab: true } : {}),
            ...(Object.keys(style).length ? { style } : {}),
            ...(parentId ? { parent: parentId } : {}),
          };
          return id;
        }

        case 'core/details': {
          const detailsEl = body.querySelector('details');
          const summaryEl = detailsEl?.querySelector(':scope > summary');
          const inline = summaryEl ? await extractInlineSpans(summaryEl) : [];
          const classes = stripWpBlockClasses(
            classListFrom(detailsEl),
            'wp-block-details',
          );
          const alignCls = classes.find((c) => c.startsWith('align'));
          const extraClasses = classes.filter((c) => !c.startsWith('align'));
          const style = {
            ...(alignCls ? { align: alignCls.replace(/^align/, '') } : {}),
            ...(extraClasses.length ? { className: extraClasses.join(' ') } : {}),
          };
          const id = allocNodeId(
            'details',
            inline.map((s) => s.text || '').join('') || 'details',
          );
          const children = [];
          nodes[id] = {
            id,
            type: 'details',
            inline,
            ...(detailsEl?.hasAttribute('open') ? { open: true } : {}),
            ...(Object.keys(style).length ? { style } : {}),
            ...(parentId ? { parent: parentId } : {}),
            children,
          };
          for (const childBlock of wpChildren) {
            const cid = await convertBlock(childBlock, id);
            if (cid) children.push(cid);
          }
          if (!children.length && detailsEl) {
            for (const el of detailsEl.children) {
              if (el.tagName?.toLowerCase() === 'summary') continue;
              if (el.tagName?.toLowerCase() === 'p') {
                const pInline = await extractInlineSpans(el);
                if (pInline.length) {
                  const pid = allocNodeId('p', pInline.map((s) => s.text || '').join(''));
                  nodes[pid] = { id: pid, type: 'paragraph', inline: pInline, parent: id };
                  children.push(pid);
                }
              }
            }
          }
          return id;
        }

        case 'core/accordion': {
          const div = body.querySelector('div');
          const classes = stripWpBlockClasses(
            classListFrom(div),
            'wp-block-accordion',
          );
          const alignCls = classes.find((c) => c.startsWith('align'));
          const extraClasses = classes.filter((c) => !c.startsWith('align'));
          let autoclose = Boolean(block.attributes?.autoclose);
          const ctxAttr = div?.getAttribute('data-wp-context');
          if (ctxAttr) {
            try {
              const ctx = JSON.parse(ctxAttr);
              if (typeof ctx.autoclose === 'boolean') autoclose = ctx.autoclose;
            } catch {
              // ignore malformed WP interactivity JSON
            }
          }
          const style = {
            ...(alignCls ? { align: alignCls.replace(/^align/, '') } : {}),
            ...(extraClasses.length ? { className: extraClasses.join(' ') } : {}),
          };
          const id = allocNodeId('accordion', 'accordion');
          const children = [];
          nodes[id] = {
            id,
            type: 'accordion',
            ...(autoclose ? { autoclose: true } : {}),
            ...(Object.keys(style).length ? { style } : {}),
            ...(parentId ? { parent: parentId } : {}),
            children,
          };
          for (const childBlock of wpChildren) {
            if (childBlock.name !== 'core/accordion-item') continue;
            const itemDom = new JSDOM(`<body>${childBlock.renderedHtml ?? ''}</body>`).window.document.body;
            const itemKids = byParent.get(childBlock.clientId) ?? [];
            const headingChild = itemKids.find((k) => k.name === 'core/accordion-heading');
            const panelChild = itemKids.find((k) => k.name === 'core/accordion-panel');
            const headingDom = headingChild
              ? new JSDOM(`<body>${headingChild.renderedHtml ?? ''}</body>`).window.document.body
              : itemDom;
            const titleEl =
              headingDom.querySelector('.wp-block-accordion-heading__toggle-title') ??
              headingDom.querySelector('button');
            const inline = titleEl ? await extractInlineSpans(titleEl) : [];
            const itemId = allocNodeId(
              'accordionItem',
              inline.map((s) => s.text || '').join('') || 'item',
            );
            const itemChildren = [];
            nodes[itemId] = {
              id: itemId,
              type: 'accordionItem',
              inline,
              parent: id,
              children: itemChildren,
            };
            const panelBlocks = panelChild ? (byParent.get(panelChild.clientId) ?? []) : [];
            for (const pb of panelBlocks) {
              const cid = await convertBlock(pb, itemId);
              if (cid) itemChildren.push(cid);
            }
            children.push(itemId);
          }
          return id;
        }

        case 'core/footnotes': {
          const ol = body.querySelector('ol');
          const notes = [];
          for (const li of ol?.querySelectorAll(':scope > li[id]') ?? []) {
            const noteId = li.getAttribute('id');
            const clone = li.cloneNode(true);
            for (const a of clone.querySelectorAll('a')) {
              if (a.getAttribute('href') === `#${noteId}-link`) {
                a.remove();
              }
            }
            const inline = await extractInlineSpans(clone);
            // Trim trailing whitespace from removing back-link
            while (
              inline.length &&
              !inline[inline.length - 1].type &&
              !inline[inline.length - 1].text.trim()
            ) {
              inline.pop();
            }
            if (inline.length && !inline[inline.length - 1].type) {
              inline[inline.length - 1].text = inline[
                inline.length - 1
              ].text.replace(/\s+$/, '');
            }
            notes.push({ id: noteId, inline });
          }
          const id = allocNodeId('footnotes', 'footnotes');
          nodes[id] = {
            id,
            type: 'footnotes',
            notes,
            ...(parentId ? { parent: parentId } : {}),
          };
          return id;
        }

        default: {
          const id = allocNodeId('raw', block.name || 'raw');
          nodes[id] = {
            id,
            type: 'raw',
            html: await normalizeRichHtmlUrls(rawHtml),
            ...(parentId ? { parent: parentId } : {}),
          };
          return id;
        }
      }
    }

    async function convertListItemElement(li, parentId) {
      const inlineContainer = li.ownerDocument.createElement('div');
      const nestedLists = [];
      for (const ch of li.childNodes) {
        if (
          ch.nodeType === 1 &&
          (ch.tagName.toLowerCase() === 'ul' ||
            ch.tagName.toLowerCase() === 'ol')
        ) {
          nestedLists.push(ch);
        } else {
          inlineContainer.appendChild(ch.cloneNode(true));
        }
      }
      const inline = await extractInlineSpans(inlineContainer);
      const id = allocNodeId(
        'listItem',
        inline.map((s) => s.text || '').join(''),
      );
      const children = [];
      nodes[id] = { id, type: 'listItem', inline, parent: parentId };
      for (const nl of nestedLists) {
        const ordered = nl.tagName.toLowerCase() === 'ol';
        const subId = allocNodeId('list', ordered ? 'ordered' : 'bullet');
        const subChildren = [];
        nodes[subId] = {
          id: subId,
          type: 'list',
          ordered,
          parent: id,
          children: subChildren,
        };
        for (const childLi of nl.children) {
          if (childLi.tagName?.toLowerCase() === 'li') {
            subChildren.push(await convertListItemElement(childLi, subId));
          }
        }
        children.push(subId);
      }
      if (children.length) nodes[id].children = children;
      return id;
    }

    const rootIds = [];
    for (const block of byParent.get('__ROOT__') ?? []) {
      const cid = await convertBlock(block, null);
      if (cid) rootIds.push(cid);
    }
    return rootIds;
  }

  return { nodes, assets, registerAsset, convertEditorBlocks, extractInlineSpans };
}

function cleanExcerptText(rawExcerpt) {
  if (!rawExcerpt) return '';
  const dom = new JSDOM(`<body>${rawExcerpt}</body>`);
  return (dom.window.document.body.textContent ?? '').trim();
}

function validateWithTailless(filePath) {
  const result = spawnSync(taillessBin, ['validate', filePath], {
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    throw new Error(
      `tailless validate failed for ${filePath}:\n${result.stderr || result.stdout}`,
    );
  }
}

async function main() {
  console.log(`Fetching published content from ${graphqlEndpoint}...`);

  const globalData = await gql(`{
    generalSettings { title description }
    footerSettings {
      heading
      body
      links { label url }
      note
    }
    home: nodeByUri(uri: "/") {
      ... on Page {
        id
        slug
        uri
        title
        date
        seoDescription
        aboutTagline
        homepageQuickLinks { label url }
        homepageEmployerTestimonials { quote name role organization }
        homepageTestimonialsTexture
        homepageSideProjectsHeading
        homepageHeroPortrait
        homepageHeroPortraitSrcSet
        homepageHeroPortraitAlt
      }
    }
    pages(first: 100) {
      nodes {
        id
        databaseId
        slug
        uri
        title
        date
        displayHeading
        displayDescription
        seoDescription
        nowContent
        featuredImage { node { ${MEDIA_FIELDS} } }
        editorBlocks(flat: true) {
          name
          clientId
          parentClientId
          renderedHtml
        }
      }
    }
  }`);

  const posts = await fetchPaginated(
    () => `query ($first: Int = 100, $after: String) {
      posts(first: $first, after: $after) {
        nodes {
          id
          slug
          date
          author { node { name } }
          title
          excerpt
          canonicalUrl
          featuredImage { node { ${MEDIA_FIELDS} } }
          editorBlocks(flat: true) {
            name
            clientId
            parentClientId
            renderedHtml
          }
        }
        pageInfo { hasNextPage endCursor }
      }
    }`,
    'posts',
  );

  const caseStudies = await fetchPaginated(
    () => `query ($first: Int = 100, $after: String) {
      caseStudies(first: $first, after: $after) {
        nodes {
          id
          slug
          date
          title
          excerpt
          selectedWorkLayout
          selectedWorkTextAlign
          selectedWorkPractice
          selectedWorkEngagementContext
          selectedWorkPhotoTreatment
          featuredImage { node { ${MEDIA_FIELDS} } }
          editorBlocks(flat: true) {
            name
            clientId
            parentClientId
            renderedHtml
          }
        }
        pageInfo { hasNextPage endCursor }
      }
    }`,
    'caseStudies',
  );

  for (const post of posts) {
    if (post.slug) routeBySlug.set(post.slug, `/writing/${post.slug}`);
  }
  for (const cs of caseStudies) {
    if (cs.slug) routeBySlug.set(cs.slug, `/case-studies/${cs.slug}`);
  }
  for (const page of globalData.pages?.nodes ?? []) {
    if (page.slug) {
      const cleanUri = (page.uri ?? `/${page.slug}`).replace(/\/+$/, '') || '/';
      routeBySlug.set(page.slug, page.slug === 'home' ? '/' : cleanUri);
    }
  }

  await rm(path.join(contentRoot, 'posts'), { recursive: true, force: true });
  await rm(path.join(contentRoot, 'case-studies'), {
    recursive: true,
    force: true,
  });
  await rm(path.join(contentRoot, 'pages'), { recursive: true, force: true });
  await mkdir(path.join(contentRoot, 'posts'), { recursive: true });
  await mkdir(path.join(contentRoot, 'case-studies'), { recursive: true });
  await mkdir(path.join(contentRoot, 'pages'), { recursive: true });
  await mkdir(mediaRoot, { recursive: true });

  // Site settings as a validated content-graph/0.1 document
  const general = globalData.generalSettings ?? {};
  const footer = globalData.footerSettings ?? {};
  const siteSettingsPath = path.join(contentRoot, 'site-settings.json');
  const siteSettings = {
    doc: {
      schema: SCHEMA,
      id: 'settings-site',
      kind: 'settings',
      slug: 'site-settings',
      title: 'Site Settings',
      siteTitle: general.title ?? null,
      siteDescription: general.description ?? null,
      footerHeading: footer.heading ?? null,
      footerBody: footer.body ?? null,
      footerLinks: (footer.links ?? []).map((link) => ({
        label: link.label ?? null,
        url: normalizeHref(link.url ?? ''),
      })),
      footerNote: footer.note ?? null,
      children: [],
    },
    nodes: {},
    assets: {},
  };
  await writeFile(
    siteSettingsPath,
    `${JSON.stringify(siteSettings, null, 2)}\n`,
    'utf8',
  );
  validateWithTailless(siteSettingsPath);

  const writtenFiles = [];

  // Export posts
  for (const post of posts) {
    const ctx = makeDocContext(post.slug);
    const featuredId = post.featuredImage?.node
      ? await exportMediaItem(
          post.featuredImage.node,
          ctx.registerAsset,
          'featured',
        )
      : undefined;
    const children = await ctx.convertEditorBlocks(post.editorBlocks);
    const graph = {
      doc: {
        schema: SCHEMA,
        id: `post-${post.slug}`,
        kind: 'post',
        slug: post.slug,
        title: post.title ?? '',
        ...(post.date ? { date: post.date } : {}),
        ...(post.author?.node?.name ? { author: post.author.node.name } : {}),
        ...(post.excerpt ? { excerpt: cleanExcerptText(post.excerpt) } : {}),
        ...(post.canonicalUrl ? { canonicalUrl: post.canonicalUrl } : {}),
        ...(featuredId ? { featured: featuredId } : {}),
        children,
      },
      nodes: ctx.nodes,
      assets: ctx.assets,
    };
    const filePath = path.join(contentRoot, 'posts', `${post.slug}.json`);
    await writeFile(filePath, `${JSON.stringify(graph, null, 2)}\n`, 'utf8');
    validateWithTailless(filePath);
    writtenFiles.push(filePath);
  }

  // Export case studies
  for (const cs of caseStudies) {
    const ctx = makeDocContext(cs.slug);
    const featuredId = cs.featuredImage?.node
      ? await exportMediaItem(
          cs.featuredImage.node,
          ctx.registerAsset,
          'featured',
        )
      : undefined;
    const children = await ctx.convertEditorBlocks(cs.editorBlocks);
    const graph = {
      doc: {
        schema: SCHEMA,
        id: `case-study-${cs.slug}`,
        kind: 'caseStudy',
        slug: cs.slug,
        title: cs.title ?? '',
        ...(cs.date ? { date: cs.date } : {}),
        ...(cs.excerpt ? { excerpt: cleanExcerptText(cs.excerpt) } : {}),
        ...(featuredId ? { featured: featuredId } : {}),
        selectedWork: {
          layout: cs.selectedWorkLayout ?? null,
          textAlign: cs.selectedWorkTextAlign ?? null,
          practice: cs.selectedWorkPractice ?? null,
          engagementContext: cs.selectedWorkEngagementContext ?? null,
          photoTreatment: cs.selectedWorkPhotoTreatment ?? null,
        },
        children,
      },
      nodes: ctx.nodes,
      assets: ctx.assets,
    };
    const filePath = path.join(contentRoot, 'case-studies', `${cs.slug}.json`);
    await writeFile(filePath, `${JSON.stringify(graph, null, 2)}\n`, 'utf8');
    validateWithTailless(filePath);
    writtenFiles.push(filePath);
  }

  // Export pages
  for (const page of globalData.pages?.nodes ?? []) {
    const ctx = makeDocContext(page.slug);
    const featuredId = page.featuredImage?.node
      ? await exportMediaItem(
          page.featuredImage.node,
          ctx.registerAsset,
          'featured',
        )
      : undefined;
    const children = await ctx.convertEditorBlocks(page.editorBlocks);
    let nowBlocks;
    let cleanNowContent;
    if (page.nowContent) {
      const normalizedHtml = await normalizeRichHtmlUrls(page.nowContent);
      const dom = new JSDOM(`<body>${normalizedHtml}</body>`);
      const paragraphs = [...dom.window.document.body.querySelectorAll('p')];
      if (paragraphs.length) {
        nowBlocks = [];
        for (const p of paragraphs) {
          const inline = await ctx.extractInlineSpans(p);
          if (inline.length) nowBlocks.push({ type: 'paragraph', inline });
        }
        cleanNowContent = paragraphs
          .map((p) => {
            p.removeAttribute('class');
            for (const el of p.querySelectorAll('*')) {
              for (const attr of [...el.attributes]) {
                if (
                  attr.name.startsWith('data-v-') ||
                  attr.name === 'data-type' ||
                  attr.name === 'data-id'
                ) {
                  el.removeAttribute(attr.name);
                }
              }
            }
            return `<p>${p.innerHTML.replace(/\u00a0/g, ' ')}</p>`;
          })
          .join('\n');
      } else {
        cleanNowContent = normalizedHtml;
      }
    }

    const doc = {
      schema: SCHEMA,
      id: `page-${page.slug}`,
      kind: 'page',
      slug: page.slug,
      title: page.title ?? '',
      uri: page.uri ?? `/${page.slug}/`,
      ...(page.date ? { date: page.date } : {}),
      ...(page.displayHeading ? { displayHeading: page.displayHeading } : {}),
      ...(page.displayDescription
        ? { displayDescription: page.displayDescription }
        : {}),
      ...(page.seoDescription ? { seoDescription: page.seoDescription } : {}),
      ...(nowBlocks?.length ? { nowBlocks } : {}),
      ...(cleanNowContent ? { nowContent: cleanNowContent } : {}),
      ...(featuredId ? { featured: featuredId } : {}),
      children,
    };

    if (page.slug === 'home' && globalData.home) {
      const home = globalData.home;
      doc.uri = '/';
      if (home.seoDescription) doc.seoDescription = home.seoDescription;
      if (home.aboutTagline) doc.aboutTagline = home.aboutTagline;
      doc.quickLinks = (home.homepageQuickLinks ?? []).map((link) => ({
        label: link.label ?? null,
        url: normalizeHref(link.url ?? ''),
      }));
      doc.employerTestimonials = home.homepageEmployerTestimonials ?? [];
      if (home.homepageTestimonialsTexture) {
        doc.testimonialsTexture = home.homepageTestimonialsTexture;
      }
      if (home.homepageSideProjectsHeading) {
        doc.sideProjectsHeading = home.homepageSideProjectsHeading;
      }
      if (home.homepageHeroPortrait) {
        const heroSrc = await copyUpload(home.homepageHeroPortrait);
        const heroSrcSet = await copySrcSet(home.homepageHeroPortraitSrcSet);
        const heroAssetId = ctx.registerAsset('hero-portrait', {
          src: heroSrc,
          alt: home.homepageHeroPortraitAlt ?? '',
          ...(heroSrcSet.length ? { srcset: heroSrcSet } : {}),
        });
        doc.heroPortrait = heroAssetId;
      }
    }

    const graph = {
      doc,
      nodes: ctx.nodes,
      assets: ctx.assets,
    };
    const filePath = path.join(contentRoot, 'pages', `${page.slug}.json`);
    await writeFile(filePath, `${JSON.stringify(graph, null, 2)}\n`, 'utf8');
    validateWithTailless(filePath);
    writtenFiles.push(filePath);
  }

  // Also ensure any hardcoded upload paths in /dev/uscis-chapters.vue exist in content/media/
  try {
    const chaptersVue = await readFile(
      path.join(repoRoot, 'apps/frontend/pages/dev/uscis-chapters.vue'),
      'utf8',
    );
    const matches = chaptersVue.matchAll(/\$\{cms\}\/([^'"\s`]+)/g);
    for (const match of matches) {
      await copyUpload(
        `http://cms.my-website.localhost/wp-content/uploads/${match[1]}`,
      );
    }
  } catch {
    // optional dev mockup
  }

  // Canonicalize formatting with tailless format on each exported content graph
  for (const filePath of writtenFiles) {
    const fmt = spawnSync(taillessBin, ['format', filePath], {
      encoding: 'utf8',
    });
    if (fmt.status !== 0) {
      throw new Error(
        `tailless format failed for ${filePath}:\n${fmt.stderr || fmt.stdout}`,
      );
    }
  }

  console.log(
    `Exported ${posts.length} posts, ${caseStudies.length} case studies, ${globalData.pages?.nodes?.length ?? 0} pages.`,
  );
  console.log(`Copied ${copiedMedia.size} media files into content/media/.`);
  if (missingMedia.size) {
    console.warn(
      `WARNING: ${missingMedia.size} referenced media files were missing from uploads:`,
      [...missingMedia],
    );
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
