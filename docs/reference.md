# Reference

## Data snapshot format

`data/docs.json` is a single JSON object with top-level metadata and a `pages` array:

```json
{
  "source": "https://docs.pears.com",
  "generatedAt": "2026-07-03T18:23:42.524Z",
  "count": 123,
  "pages": [
    {
      "path": "/explanation/workers",
      "url": "https://docs.pears.com/explanation/workers/",
      "title": "Workers",
      "section": "explanation",
      "description": "Why a Pear app's peer-to-peer logic lives in a Bare worker...",
      "content": "# Workers\n\n...full markdown...",
      "chars": 13048,
      "ok": true
    }
  ]
}
```

```{list-table}
:header-rows: 1
:widths: 25 75

* - Field
  - Description
* - `source`
  - Origin the snapshot was fetched from.
* - `generatedAt`
  - ISO 8601 timestamp of when the snapshot was produced.
* - `count`
  - Number of pages included.
* - `path`
  - Normalized page path, used as the primary identifier.
* - `url`
  - Canonical documentation URL for the page.
* - `title`
  - Page title, taken from `llms.txt` or the first heading.
* - `section`
  - Top-level section derived from the path.
* - `description`
  - One-line summary from `llms.txt`.
* - `content`
  - Full page content as markdown.
* - `chars`
  - Character count of the content.
```

## Troubleshooting

The server exits immediately with a message about `data/docs.json`.
: The snapshot is missing. Run `npm run fetch` to generate it.

The client shows the server as failed or not connected.
: Confirm the path in the client configuration is absolute and points to `src/index.js`, and
  that `npm install` has been run so dependencies are present. Run
  `node scripts/smoke-test.mjs` to test the server in isolation.

The tools are registered but not available in the assistant.
: MCP tools are loaded when a session starts. Start a new session after registering the
  server.

Search returns no results.
: Try broader or fewer terms, or use `list_docs` to browse a section directly. Search matches
  whole terms against titles, paths, descriptions, and page bodies.
