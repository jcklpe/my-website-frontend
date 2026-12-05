import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import {
  createError,
  getHeader,
  getRouterParam,
  sendStream,
  setHeader,
  setResponseStatus,
} from 'h3';

const MIME_TYPES: Record<string, string> = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
};

function resolveMediaRoot(): string {
  const candidates = [
    path.resolve(process.cwd(), 'content/media'),
    path.resolve(process.cwd(), '../../content/media'),
  ];

  for (const candidate of candidates) {
    if (candidate.endsWith(path.join('content', 'media'))) {
      // Prefer repo root when invoked from apps/frontend
      if (process.cwd().endsWith(path.join('apps', 'frontend'))) {
        return candidates[1]!;
      }
      return candidates[0]!;
    }
  }

  return candidates[0]!;
}

export default defineEventHandler(async (event) => {
  const rawAssetPath = getRouterParam(event, 'path');
  let assetSegments: string[];

  try {
    assetSegments = decodeURIComponent(rawAssetPath ?? '').split('/');
  } catch {
    throw createError({ statusCode: 404 });
  }

  if (
    assetSegments.length === 0 ||
    assetSegments.some(
      (segment) => !segment || segment === '.' || segment === '..',
    )
  ) {
    throw createError({ statusCode: 404 });
  }

  const mediaRoot = resolveMediaRoot();
  const rootWithSep = mediaRoot.endsWith(path.sep)
    ? mediaRoot
    : `${mediaRoot}${path.sep}`;
  const filePath = path.resolve(mediaRoot, ...assetSegments);

  if (!filePath.startsWith(rootWithSep)) {
    throw createError({ statusCode: 404 });
  }

  let fileStat;

  try {
    fileStat = await stat(filePath);
  } catch {
    throw createError({ statusCode: 404 });
  }

  if (!fileStat.isFile()) {
    throw createError({ statusCode: 404 });
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';

  setHeader(event, 'Content-Type', contentType);
  setHeader(event, 'Accept-Ranges', 'bytes');
  setHeader(event, 'Cache-Control', 'public, max-age=3600');

  const rangeHeader = getHeader(event, 'range');

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());

    if (match) {
      const total = fileStat.size;
      const start = match[1] ? Number.parseInt(match[1], 10) : 0;
      const end = match[2]
        ? Math.min(Number.parseInt(match[2], 10), total - 1)
        : total - 1;

      if (
        Number.isFinite(start) &&
        Number.isFinite(end) &&
        start >= 0 &&
        end >= start &&
        start < total
      ) {
        setResponseStatus(event, 206);
        setHeader(event, 'Content-Range', `bytes ${start}-${end}/${total}`);
        setHeader(event, 'Content-Length', end - start + 1);

        return sendStream(event, createReadStream(filePath, { start, end }));
      }
    }
  }

  setHeader(event, 'Content-Length', fileStat.size);

  return sendStream(event, createReadStream(filePath));
});
