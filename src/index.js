#!/usr/bin/env node
// Pear Docs MCP server.
//
// Serves the Pear by Holepunch documentation (docs.pears.com) over the Model
// Context Protocol so an agent can browse the catalog, search across pages, and
// read full page content while figuring out what a Pear project needs.
//
// Content comes from data/docs.json, a snapshot produced by scripts/fetch-docs.mjs.
// Run `npm run refresh` to re-snapshot when the upstream docs change.

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_FILE = join(__dirname, '..', 'data', 'docs.json');

// ---------------------------------------------------------------------------
// Load the snapshot
// ---------------------------------------------------------------------------

let DB;
try {
  DB = JSON.parse(await readFile(DATA_FILE, 'utf8'));
} catch (err) {
  console.error(
    `[pear-docs-mcp] Could not read ${DATA_FILE}. Run "npm run fetch" first.\n${err.message}`
  );
  process.exit(1);
}

const PAGES = DB.pages;
const BY_PATH = new Map(PAGES.map((p) => [p.path, p]));
const SECTIONS = [...new Set(PAGES.map((p) => p.section))].sort();

// ---------------------------------------------------------------------------
// Lookup + search helpers
// ---------------------------------------------------------------------------

// Accept "/explanation/workers", "explanation/workers", "workers", or a full URL.
function resolvePage(idOrPath) {
  if (!idOrPath) return null;
  let key = idOrPath.trim();
  try {
    if (key.startsWith('http')) key = new URL(key).pathname;
  } catch {
    /* ignore */
  }
  if (key.length > 1 && key.endsWith('/')) key = key.slice(0, -1);
  if (!key.startsWith('/')) key = '/' + key;

  if (BY_PATH.has(key)) return BY_PATH.get(key);

  // Fall back to a unique suffix match on the last path segment.
  const slug = key.split('/').filter(Boolean).pop();
  const matches = PAGES.filter((p) => p.path.endsWith('/' + slug));
  if (matches.length === 1) return matches[0];
  return null;
}

function tokenize(q) {
  return q
    .toLowerCase()
    .split(/[^a-z0-9+\-]+/i)
    .filter((t) => t.length > 1);
}

// Weighted scoring: title/description/path hits count more than body hits.
function scorePage(page, terms, phrase) {
  const title = page.title.toLowerCase();
  const desc = page.description.toLowerCase();
  const path = page.path.toLowerCase();
  const body = page.content.toLowerCase();

  let score = 0;
  for (const t of terms) {
    if (title.includes(t)) score += 10;
    if (path.includes(t)) score += 6;
    if (desc.includes(t)) score += 4;
    const bodyHits = body.split(t).length - 1;
    if (bodyHits > 0) score += Math.min(bodyHits, 8);
  }
  // Exact phrase bonuses.
  if (phrase.length > 2) {
    if (title.includes(phrase)) score += 15;
    if (body.includes(phrase)) score += 5;
  }
  return score;
}

// Pull a short context window around the first matching term in the body.
function snippet(page, terms, radius = 160) {
  const body = page.content;
  const lower = body.toLowerCase();
  let at = -1;
  for (const t of terms) {
    const idx = lower.indexOf(t);
    if (idx !== -1 && (at === -1 || idx < at)) at = idx;
  }
  if (at === -1) return page.description || body.slice(0, radius * 2);
  const start = Math.max(0, at - radius);
  const end = Math.min(body.length, at + radius);
  return (start > 0 ? '…' : '') + body.slice(start, end).replace(/\s+/g, ' ').trim() + (end < body.length ? '…' : '');
}

// ---------------------------------------------------------------------------
// MCP server
// ---------------------------------------------------------------------------

const server = new McpServer({
  name: 'pear-docs',
  version: '1.0.0',
});

server.registerTool(
  'list_docs',
  {
    title: 'List Pear docs',
    description:
      'Browse the catalog of Pear (Holepunch) documentation pages. Optionally filter by ' +
      `section (${SECTIONS.join(', ')}) or by a substring of the title/path. ` +
      'Returns each page path, title, and one-line description — use get_doc to read one.',
    inputSchema: {
      section: z
        .enum(SECTIONS)
        .optional()
        .describe('Restrict to one top-level section.'),
      filter: z
        .string()
        .optional()
        .describe('Case-insensitive substring to match against title, path, or description.'),
    },
  },
  async ({ section, filter }) => {
    let pages = PAGES;
    if (section) pages = pages.filter((p) => p.section === section);
    if (filter) {
      const f = filter.toLowerCase();
      pages = pages.filter(
        (p) =>
          p.title.toLowerCase().includes(f) ||
          p.path.toLowerCase().includes(f) ||
          p.description.toLowerCase().includes(f)
      );
    }

    if (pages.length === 0) {
      return { content: [{ type: 'text', text: 'No pages matched.' }] };
    }

    // Group by section for readability.
    const groups = {};
    for (const p of pages) (groups[p.section] ||= []).push(p);

    let out = `# Pear docs (${pages.length} of ${PAGES.length} pages)\n`;
    out += `Source: ${DB.source} · snapshot ${DB.generatedAt}\n`;
    for (const sec of Object.keys(groups).sort()) {
      out += `\n## ${sec}\n`;
      for (const p of groups[sec]) {
        out += `- \`${p.path}\` — **${p.title}**` + (p.description ? `: ${p.description}` : '') + '\n';
      }
    }
    return { content: [{ type: 'text', text: out.trim() }] };
  }
);

server.registerTool(
  'search_docs',
  {
    title: 'Search Pear docs',
    description:
      'Full-text search across all Pear documentation pages. Returns the best-matching ' +
      'pages ranked by relevance, each with a matching snippet and its path. ' +
      'Use get_doc with a returned path to read the full page.',
    inputSchema: {
      query: z.string().min(2).describe('Search terms, e.g. "hyperswarm topic discovery" or "OTA update".'),
      section: z.enum(SECTIONS).optional().describe('Optionally restrict results to one section.'),
      limit: z.number().int().min(1).max(25).optional().describe('Max results (default 8).'),
    },
  },
  async ({ query, section, limit }) => {
    const terms = tokenize(query);
    const phrase = query.toLowerCase().trim();
    if (terms.length === 0) {
      return { content: [{ type: 'text', text: 'Query had no searchable terms.' }] };
    }
    let pool = section ? PAGES.filter((p) => p.section === section) : PAGES;
    const ranked = pool
      .map((p) => ({ p, score: scorePage(p, terms, phrase) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit || 8);

    if (ranked.length === 0) {
      return {
        content: [
          { type: 'text', text: `No matches for "${query}". Try list_docs to browse, or broader terms.` },
        ],
      };
    }

    let out = `# Search results for "${query}" (${ranked.length})\n`;
    for (const { p, score } of ranked) {
      out += `\n### ${p.title}  \n`;
      out += `\`${p.path}\`  · section: ${p.section} · score ${score}\n`;
      out += `> ${snippet(p, terms)}\n`;
    }
    out += `\nRead a page with get_doc("<path>").`;
    return { content: [{ type: 'text', text: out.trim() }] };
  }
);

server.registerTool(
  'get_doc',
  {
    title: 'Read a Pear doc page',
    description:
      'Return the full markdown content of a single Pear documentation page. Accepts a ' +
      'path ("/explanation/workers"), a bare slug ("workers"), or the full docs.pears.com URL.',
    inputSchema: {
      path: z.string().describe('Page path, slug, or full URL (see list_docs / search_docs).'),
    },
  },
  async ({ path }) => {
    const page = resolvePage(path);
    if (!page) {
      const guesses = PAGES.filter((p) =>
        p.path.includes(path.toLowerCase().replace(/^\/+/, ''))
      )
        .slice(0, 5)
        .map((p) => p.path);
      return {
        content: [
          {
            type: 'text',
            text:
              `No page found for "${path}".` +
              (guesses.length ? ` Did you mean:\n${guesses.map((g) => `- ${g}`).join('\n')}` : ' Use list_docs to browse.'),
          },
        ],
        isError: true,
      };
    }
    const header =
      `# ${page.title}\n` +
      `URL: ${page.url}\n` +
      `Section: ${page.section}\n` +
      (page.description ? `Summary: ${page.description}\n` : '') +
      `\n---\n\n`;
    return { content: [{ type: 'text', text: header + page.content }] };
  }
);

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

const transport = new StdioServerTransport();
await server.connect(transport);
console.error(
  `[pear-docs-mcp] ready — ${PAGES.length} pages across sections: ${SECTIONS.join(', ')}`
);
