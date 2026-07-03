#!/usr/bin/env node
// Snapshot the Pear documentation (docs.pears.com) into data/docs.json.
//
// Source of truth:
//   - sitemap.xml            -> the full list of pages
//   - <page>.md              -> clean per-page markdown (append ".md" to the URL)
//   - llms.txt               -> one-line description per page
//
// The result is a self-contained JSON file the MCP server reads at startup,
// so the server works offline and without hitting the network per request.

import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DATA_DIR = join(ROOT, 'data');
const OUT_FILE = join(DATA_DIR, 'docs.json');

const ORIGIN = 'https://docs.pears.com';
const SITEMAP_URL = `${ORIGIN}/sitemap.xml`;
const LLMS_URL = `${ORIGIN}/llms.txt`;

const CONCURRENCY = 6;

async function fetchText(url, { retries = 3 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.text();
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  throw lastErr;
}

// Parse <loc> entries out of sitemap.xml.
function parseSitemap(xml) {
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  return locs.filter((u) => u.startsWith(ORIGIN));
}

// Parse llms.txt lines of the form:  - [Title](/path): description
function parseLlms(text) {
  const map = new Map();
  for (const line of text.split('\n')) {
    const m = line.match(/^\s*-\s*\[([^\]]+)\]\(([^)]+)\):\s*(.*)$/);
    if (!m) continue;
    const [, title, path, description] = m;
    map.set(normalizePath(path), { title: title.trim(), description: description.trim() });
  }
  return map;
}

// "/explanation/workers/" -> "/explanation/workers"; keep "/" as "/".
function normalizePath(u) {
  let p = u;
  try {
    if (u.startsWith('http')) p = new URL(u).pathname;
  } catch {
    /* ignore */
  }
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  return p || '/';
}

// URL -> the markdown endpoint (append ".md" to the path, root is "/index.md").
function mdUrl(pageUrl) {
  const path = normalizePath(pageUrl);
  if (path === '/') return `${ORIGIN}/index.md`;
  return `${ORIGIN}${path}.md`;
}

// Top-level section for grouping/filtering.
function sectionOf(path) {
  const seg = path.split('/').filter(Boolean)[0];
  if (!seg) return 'overview';
  return seg; // explanation | getting-started | how-to | reference
}

// First markdown heading, if any, as a fallback title.
function firstHeading(md) {
  const m = md.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : null;
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      results[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return results;
}

async function main() {
  console.error('Fetching sitemap and llms.txt ...');
  const [sitemapXml, llmsText] = await Promise.all([
    fetchText(SITEMAP_URL),
    fetchText(LLMS_URL).catch(() => ''),
  ]);

  const urls = parseSitemap(sitemapXml);
  const llms = parseLlms(llmsText);
  console.error(`Found ${urls.length} pages. Downloading markdown ...`);

  let done = 0;
  const pages = await mapLimit(urls, CONCURRENCY, async (url) => {
    const path = normalizePath(url);
    let content = '';
    let ok = true;
    try {
      content = await fetchText(mdUrl(url));
    } catch (err) {
      ok = false;
      console.error(`  ! failed ${path}: ${err.message}`);
    }
    done++;
    if (done % 20 === 0) console.error(`  ... ${done}/${urls.length}`);

    const meta = llms.get(path) || {};
    const title = meta.title || firstHeading(content) || path;
    return {
      path,
      url,
      title,
      section: sectionOf(path),
      description: meta.description || '',
      content: content.trim(),
      chars: content.trim().length,
      ok,
    };
  });

  const good = pages.filter((p) => p.ok && p.content);
  const bundle = {
    source: ORIGIN,
    generatedAt: new Date().toISOString(),
    count: good.length,
    pages: good.sort((a, b) => a.path.localeCompare(b.path)),
  };

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(OUT_FILE, JSON.stringify(bundle, null, 2));
  console.error(
    `\nSaved ${good.length} pages (${pages.length - good.length} skipped) to ${OUT_FILE}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
