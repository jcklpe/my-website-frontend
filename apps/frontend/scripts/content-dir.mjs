import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export function resolveContentDir(repoRoot) {
  const envDir = process.env.TAILLESS_CONTENT_DIR?.trim();
  if (envDir) {
    return path.isAbsolute(envDir) ? envDir : path.resolve(repoRoot, envDir);
  }

  const tomlPath = path.join(repoRoot, 'content.toml');
  if (existsSync(tomlPath)) {
    const raw = readFileSync(tomlPath, 'utf8');
    for (const rawLine of raw.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#') || line.startsWith('[')) continue;
      const eq = line.indexOf('=');
      if (eq <= 0) continue;
      if (line.slice(0, eq).trim() !== 'content_dir') continue;
      const val = line
        .slice(eq + 1)
        .trim()
        .replace(/^(['"])(.*)\1$/, '$2');
      if (val) return path.isAbsolute(val) ? val : path.resolve(repoRoot, val);
    }
  }

  return path.join(repoRoot, 'content');
}

export function resolveContentMediaDir(repoRoot) {
  return path.join(resolveContentDir(repoRoot), 'media');
}
